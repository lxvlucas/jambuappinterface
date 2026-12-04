// Publicar avaliação com a API (fase 5c): busca do restaurante no servidor, recentes, envio das fotos e o post.
// Sem React, para os testes rodarem sem tela; os hooks ficam em src/data/review-queries.ts.
import type { Restaurant, ReviewDraft } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { ErroApi } from "./http";
import { mealFromApi, mealRequestFromDraft, restaurantFromResponse, type MapperContext } from "./mappers";
import type { Eu } from "./remoto";
import { fotoEnviadaSchema, mealPageSchema, mealSchema, sugestoesSchema, type MealDto } from "./schemas";

const RECENTES = 5;
const POSTS_PARA_RECENTES = 21;

/** A mesma normalização da API (NomesRestaurantes.normalizar): sem acento, minúsculas, só letras e números. */
const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** A API só busca com 2 letras ou números (menos que isso dá 400): antes disso a tela mostra os recentes. */
export const termoBuscavel = (termo: string) => normalizar(termo).length >= 2;

/** Busca no catálogo do Jambu (sem a ampliação pelo Google). `tokenSessao`: um por abertura do seletor. */
/** Sugestão do Google (Places): só o id é guardado pela API; a descrição é para mostrar e não vira dado nosso. */
export type SugestaoGoogle = { googlePlaceId: string; descricao: string };
export type ResultadoBusca = {
  locais: Restaurant[];
  google: SugestaoGoogle[];
  /** Texto de atribuição exigido pelo Google quando há sugestões dele. */
  atribuicaoGoogle: string | null;
  /** Há lugares locais e o Google ainda não foi consultado: "Ver mais no Google Maps" repete com `ampliar`. */
  podeVerMais: boolean;
};

/**
 * Busca: primeiro o catálogo do Jambu (Overture + cadastros); sem nada local, a API já consulta o Google.
 * Com locais, o Google só entra quando a pessoa pede (`ampliar`).
 */
export async function buscarRestaurantes(
  cliente: ClienteApi,
  termo: string,
  tokenSessao: string,
  ampliar = false,
): Promise<ResultadoBusca> {
  if (!termoBuscavel(termo)) return { locais: [], google: [], atribuicaoGoogle: null, podeVerMais: false };
  const caminho =
    `/api/restaurantes?termo=${encodeURIComponent(termo.trim())}&tokenSessao=${encodeURIComponent(tokenSessao)}` +
    (ampliar ? "&ampliar=true" : "");
  const resposta = await cliente.ler(caminho, sugestoesSchema);
  return {
    locais: resposta.locais.map(restaurantFromResponse),
    google: resposta.itens.map((i) => ({ googlePlaceId: i.googlePlaceId, descricao: i.descricao })),
    atribuicaoGoogle: resposta.itens.length > 0 ? resposta.atribuicaoGoogleMaps : null,
    podeVerMais: resposta.podeVerMais,
  };
}

/** Restaurantes dos meus últimos posts, do mais recente ao mais antigo, sem repetir (até 5). */
export async function carregarRecentes(cliente: ClienteApi, ctx: MapperContext, eu: Eu): Promise<Restaurant[]> {
  const pagina = await cliente.ler(`/api/usuarios/${encodeURIComponent(eu.id)}/meals?limite=${POSTS_PARA_RECENTES}`, mealPageSchema);
  const vistos = new Map<string, Restaurant>();
  for (const dto of pagina.itens) {
    const { restaurant } = mealFromApi(dto, ctx).meal;
    if (!vistos.has(restaurant.id)) vistos.set(restaurant.id, restaurant);
  }
  return [...vistos.values()].slice(0, RECENTES);
}

/**
 * Publicador de um rascunho (vive enquanto o fluxo de avaliação está aberto):
 * - cada foto sobe uma vez (POST /api/fotos); tentar de novo reaproveita as que já subiram;
 * - o post vai com uma Idempotency-Key gerada uma vez e repetida nas novas tentativas (não duplica);
 * - se a API recusar (400, ex.: foto solta vencida), a próxima tentativa sobe as fotos de novo, com chave nova.
 */
export function criarPublicador(cliente: ClienteApi, novaChave: () => string) {
  let fotos = new Map<string, string>();
  let chave: string | null = null;

  async function enviarFoto(uri: string): Promise<string> {
    const pronta = fotos.get(uri);
    if (pronta) return pronta;
    const foto = await cliente.enviarArquivo("/api/fotos", { uri, nome: "foto.jpg", tipo: "image/jpeg" }, fotoEnviadaSchema);
    fotos.set(uri, foto.id);
    return foto.id;
  }

  return {
    async publicar(draft: ReviewDraft): Promise<MealDto> {
      const porPrato: Record<string, string> = {};
      // Uma de cada vez: no 4G, várias fotos de 1 MB juntas disputam a banda e estouram o tempo limite.
      for (const dish of draft.dishes) porPrato[dish.id] = await enviarFoto(dish.imageUrl);
      chave ??= novaChave();
      try {
        const meal = await cliente.escrever(
          "/api/meals",
          { metodo: "POST", corpo: mealRequestFromDraft(draft, porPrato), headers: { "Idempotency-Key": chave } },
          mealSchema,
        );
        chave = null;
        return meal;
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 400) {
          fotos = new Map();
          chave = null;
        }
        throw erro;
      }
    },
  };
}

export type Publicador = ReturnType<typeof criarPublicador>;
