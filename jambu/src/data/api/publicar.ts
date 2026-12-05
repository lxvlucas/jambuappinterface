// Publicar avaliação com a API (fase 5c): busca do restaurante no servidor, recentes, envio das fotos e o post.
// Sem React, para os testes rodarem sem tela; os hooks ficam em src/data/review-queries.ts.
import type { Restaurant, ReviewDraft } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { BuscaAguarde } from "./busca-endereco";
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

/**
 * Uma linha da busca (E4), na ordem da API. Jambu: o restaurante do catálogo, com rua e bairro e a nota média.
 * Google: lugar ainda não cadastrado; nome e endereço só são exibidos (os termos do Google não deixam guardar).
 */
export type ItemBusca =
  | { tipo: "jambu"; restaurant: Restaurant; endereco: string | null; nota: number | null; avaliacoes: number }
  | { tipo: "google"; googlePlaceId: string; nome: string; endereco: string | null };

export type RespostaBusca = {
  itens: ItemBusca[];
  /** Texto de atribuição exigido pelo Google quando há item dele. */
  atribuicaoGoogle: string | null;
  /** O catálogo já trouxe 3 ou mais e a API pulou o Google: "Buscar no Google Maps" repete com `ampliar`. */
  podeBuscarNoGoogle: boolean;
};

const ATRIBUICAO_GOOGLE = "Google Maps";
const VAZIA: RespostaBusca = { itens: [], atribuicaoGoogle: null, podeBuscarNoGoogle: false };

/**
 * Busca de restaurante (lista única): o catálogo do Jambu e, quando ele traz pouco, o Google. `tokenSessao`: um por
 * abertura do seletor. `ampliar`: o link "Buscar no Google Maps". AGUARDE (mais de 1 busca por segundo) lança
 * `BuscaAguarde`, e o hook tenta de novo.
 */
export async function buscarRestaurantes(
  cliente: ClienteApi,
  termo: string,
  tokenSessao: string,
  ampliar = false,
): Promise<RespostaBusca> {
  if (!termoBuscavel(termo)) return VAZIA;
  const caminho =
    `/api/restaurantes?termo=${encodeURIComponent(termo.trim())}&tokenSessao=${encodeURIComponent(tokenSessao)}` +
    (ampliar ? "&ampliar=true" : "");
  const resposta = await cliente.ler(caminho, sugestoesSchema);
  if (resposta.estadoExterno === "AGUARDE") throw new BuscaAguarde();
  const itens = resposta.resultados.flatMap((r): ItemBusca[] => {
    if (r.tipo === "JAMBU" && r.restaurante) {
      const restaurant = restaurantFromResponse(r.restaurante);
      const name = restaurant.name || r.nome;
      if (!name) return [];
      return [{
        tipo: "jambu",
        restaurant: { ...restaurant, name },
        endereco: r.endereco,
        nota: r.notaMedia,
        avaliacoes: r.quantidadeAvaliacoes,
      }];
    }
    if (r.tipo === "GOOGLE" && r.googlePlaceId && r.nome) {
      return [{ tipo: "google", googlePlaceId: r.googlePlaceId, nome: r.nome, endereco: r.endereco }];
    }
    return [];
  });
  return {
    itens,
    // Conteúdo do Google só aparece com a atribuição junto (os termos exigem).
    atribuicaoGoogle: itens.some((i) => i.tipo === "google") ? (resposta.atribuicaoGoogleMaps ?? ATRIBUICAO_GOOGLE) : null,
    podeBuscarNoGoogle: resposta.estadoExterno === "NAO_SOLICITADO" && resposta.podeVerMais,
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
