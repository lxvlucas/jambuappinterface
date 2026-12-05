// Busca de endereço do "Onde fica?": digitar para chegar na área, arrastar para ajustar.
// POST /api/restaurantes/enderecos/sugestoes e /enderecos/locais. O termo e o token vão só no corpo; sugestões e
// ponto do Google são só exibidos ou movem a câmera: o app não guarda nem loga nada daqui.
import type { ClienteApi } from "./cliente";
import type { PontoDoMapa } from "./endereco-ponto";
import { localEnderecoSchema, sugestoesEnderecoSchema } from "./schemas";

/** A pessoa digitou de novo antes de 1 s (limite por pessoa da API): a busca tenta de novo em seguida. */
export class BuscaAguarde extends Error {
  constructor() {
    super("Busca de endereço: aguarde");
    this.name = "BuscaAguarde";
  }
}

export type SugestaoEndereco = { id: string; principal: string; secundario: string | null };
export type RespostaSugestoes = { sugestoes: SugestaoEndereco[]; estado: string; atribuicao: string | null };
export type PontoDoLugar = PontoDoMapa;

export async function buscarSugestoesEndereco(
  cliente: ClienteApi,
  termo: string,
  tokenSessao: string,
): Promise<RespostaSugestoes> {
  const r = await cliente.escrever(
    "/api/restaurantes/enderecos/sugestoes",
    { metodo: "POST", corpo: { termo, tokenSessao } },
    sugestoesEnderecoSchema,
  );
  if (r.estado === "AGUARDE") throw new BuscaAguarde();
  // Conteúdo do Google só aparece com a atribuição junto.
  const sugestoes = r.atribuicao
    ? r.sugestoes.map((s) => ({ id: s.googlePlaceId, principal: s.principal, secundario: s.secundario }))
    : [];
  return { sugestoes, estado: r.estado, atribuicao: r.atribuicao };
}

/**
 * Fecha a sessão do autocomplete. Null (fora da área, Google fora do ar): a pessoa arrasta o mapa. Escolher no mesmo
 * segundo da última busca dá AGUARDE (limite por pessoa da API): o hook tenta de novo.
 */
export async function localizarEndereco(
  cliente: ClienteApi,
  googlePlaceId: string,
  tokenSessao: string,
): Promise<PontoDoLugar | null> {
  const r = await cliente.escrever(
    "/api/restaurantes/enderecos/locais",
    { metodo: "POST", corpo: { googlePlaceId, tokenSessao } },
    localEnderecoSchema,
  );
  if (r.estado === "AGUARDE") throw new BuscaAguarde();
  return r.latitude === null || r.longitude === null ? null : { latitude: r.latitude, longitude: r.longitude };
}
