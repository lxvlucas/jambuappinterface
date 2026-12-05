// Endereço do ponto confirmado no mapa (miniatura de "Adicionar restaurante"): POST /api/restaurantes/enderecos.
// Vem do Google pelo servidor e é só exibido: o app não guarda nem loga o texto, e o ponto vai só no corpo.
// Sem React, para os testes rodarem sem tela; o hook fica em src/data/review-queries.ts.
import type { ClienteApi } from "./cliente";
import { enderecoPontoSchema } from "./schemas";

export type EnderecoDoPonto = { texto: string | null; atribuicao: string | null };
export type PontoDoMapa = { latitude: number; longitude: number };

const NADA: EnderecoDoPonto = { texto: null, atribuicao: null };

/** Limite, fora da área ou Google fora do ar chegam como `endereco: null`: nada a mostrar, sem erro. */
export async function buscarEnderecoDoPonto(
  cliente: ClienteApi,
  ponto: PontoDoMapa,
): Promise<EnderecoDoPonto> {
  const resposta = await cliente.escrever(
    "/api/restaurantes/enderecos",
    { metodo: "POST", corpo: { latitude: ponto.latitude, longitude: ponto.longitude } },
    enderecoPontoSchema,
  );
  // Conteúdo do Google só aparece com a atribuição junto.
  if (!resposta.endereco || !resposta.atribuicao) return NADA;
  return { texto: resposta.endereco, atribuicao: resposta.atribuicao };
}
