// "Adicionar restaurante" na avaliação: POST /api/restaurantes/cadastros (a API cria como PROVISORIO).
// Sem React, para os testes rodarem sem tela; o hook fica em src/data/review-queries.ts.
// - Uma Idempotency-Key por pedido: repetida na nova tentativa e no "criar mesmo assim" (a API não duplica);
//   chave nova só quando nome, ponto ou tipo mudam (a mesma chave com outros dados a API recusa com 409).
// - O ponto vai só no corpo desta chamada: o app não guarda nem loga a localização.
import type { Restaurant } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { ErroApi, ErroRede } from "./http";
import { restaurantFromResponse } from "./mappers";
import type { components } from "./schema";
import { cadastroRestauranteSchema, restauranteSchema } from "./schemas";

export type Categoria = components["schemas"]["CadastroRestauranteRequest"]["categoria"];
/**
 * De onde vem o ponto (E5). GOOGLE: o endereço do Google ficou marcado e a API usa o ponto de lá (o app não manda).
 * APARELHO/MAPA: o GPS de quem está no lugar ou o pino do mapa. Sem origem: cadastro sem Google, o ponto é o enviado.
 */
export type DadosDoPonto =
  | { origemPonto: "GOOGLE" }
  | { origemPonto?: "APARELHO" | "MAPA"; latitude: number; longitude: number };
export type NovoRestaurante = DadosDoPonto & {
  nome: string;
  categoria: Categoria;
  /** Veio de uma sugestão do Google: a API confere o id e guarda só ele (nome e ponto continuam da pessoa). */
  googlePlaceId?: string;
  /** Token da busca em que a sugestão apareceu (o mesmo da sessão de busca). */
  tokenSessao?: string;
};
export type Parecido = { restaurant: Restaurant; distanciaMetros: number };
export type ResultadoCadastro = { tipo: "pronto"; restaurant: Restaurant } | { tipo: "parecidos"; parecidos: Parecido[] };

export function criarCadastrador(cliente: ClienteApi, novaChave: () => string) {
  let pedido: { dados: string; chave: string } | null = null;

  return {
    /** `distintos`: ids dos parecidos que a pessoa disse não serem o mesmo lugar ("criar mesmo assim"). */
    async cadastrar(pedidoDaTela: NovoRestaurante, distintos: string[] = []): Promise<ResultadoCadastro> {
      const dados = { ...pedidoDaTela, nome: pedidoDaTela.nome.trim() };
      const assinatura = JSON.stringify(dados);
      if (pedido?.dados !== assinatura) pedido = { dados: assinatura, chave: novaChave() };
      const resposta = await cliente.escrever(
        "/api/restaurantes/cadastros",
        { metodo: "POST", corpo: { ...dados, distintosConfirmados: distintos }, headers: { "Idempotency-Key": pedido.chave } },
        cadastroRestauranteSchema,
      );
      if (resposta.situacao === "CONFIRMAR_DUPLICATAS")
        return {
          tipo: "parecidos",
          parecidos: resposta.candidatos.map((c) => ({
            restaurant: restaurantFromResponse(c.restaurante),
            distanciaMetros: c.distanciaMetros,
          })),
        };
      // CRIADO, REUTILIZADO ou CRIADO_SEM_GOOGLE: sempre com o restaurante.
      if (!resposta.restaurante) throw new ErroApi(502, "resposta_invalida", "O servidor respondeu algo inesperado. Tente de novo.");
      return { tipo: "pronto", restaurant: restaurantFromResponse(resposta.restaurante) };
    },
  };
}

export type Cadastrador = ReturnType<typeof criarCadastrador>;

export type SelecaoGoogle = { googlePlaceId: string; tokenSessao: string; textoBusca: string };
export type ResultadoSelecao = { tipo: "pronto"; restaurant: Restaurant } | { tipo: "cadastrar" };

/**
 * Tocar numa sugestão do Google: se o lugar já está no Jambu (ou casa com o Overture), a API devolve o restaurante;
 * se é novo, responde 422 `cadastro_necessario` e a pessoa segue para "Adicionar restaurante" ligado a esse id.
 */
export async function selecionarSugestaoGoogle(cliente: ClienteApi, selecao: SelecaoGoogle): Promise<ResultadoSelecao> {
  try {
    const resposta = await cliente.escrever(
      "/api/restaurantes/selecoes",
      { metodo: "POST", corpo: { ...selecao, textoBusca: selecao.textoBusca.trim().slice(0, 100) } },
      restauranteSchema,
    );
    return { tipo: "pronto", restaurant: restaurantFromResponse(resposta) };
  } catch (erro) {
    if (erro instanceof ErroApi && erro.codigo === "cadastro_necessario") return { tipo: "cadastrar" };
    throw erro;
  }
}

/** Texto curto para mostrar abaixo do botão; o formulário continua preenchido. */
export function mensagemErroCadastro(erro: unknown): string {
  if (erro instanceof ErroRede) return "Sem conexão. Tente de novo.";
  if (erro instanceof ErroApi && erro.codigo === "fora_da_area") return "O Jambu ainda está só na Grande São Luís.";
  // O limite por dia é configurável na API, que já manda o texto com o número certo.
  if (erro instanceof ErroApi && erro.codigo === "limite_cadastros") return erro.message;
  if (erro instanceof ErroApi && erro.codigo === "ponto_indisponivel")
    return "Não foi possível confirmar o endereço do Google. Use “Estou no restaurante agora” ou mude o endereço.";
  return "Não foi possível adicionar o restaurante. Tente de novo.";
}
