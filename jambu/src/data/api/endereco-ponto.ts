// Endereço do ponto confirmado no mapa ("Adicionar restaurante", opção "outro endereço"): POST /api/restaurantes/enderecos.
// Vem do Google pelo servidor e é só exibido: o app não guarda nem loga o texto, e o ponto vai só no corpo.
// Sem React, para os testes rodarem sem tela; o hook fica em src/data/review-queries.ts.
import type { ClienteApi } from "./cliente";
import { enderecoPontoSchema } from "./schemas";

/** "Av. Litorânea, 8" em cima, "Quintas do Calhau, São Luís" embaixo, com a atribuição exigida pelo Google. */
export type EnderecoDoPonto = { rua: string; regiao: string | null; atribuicao: string };
export type PontoDoMapa = { latitude: number; longitude: number };

/** Limite, fora da área ou Google fora do ar chegam sem rua: null, nada a mostrar, sem erro. */
export async function buscarEnderecoDoPonto(cliente: ClienteApi, ponto: PontoDoMapa): Promise<EnderecoDoPonto | null> {
  const resposta = await cliente.escrever(
    "/api/restaurantes/enderecos",
    { metodo: "POST", corpo: { latitude: ponto.latitude, longitude: ponto.longitude } },
    enderecoPontoSchema,
  );
  // Conteúdo do Google só aparece com a atribuição junto.
  if (!resposta.rua || !resposta.atribuicao) return null;
  return { rua: resposta.rua, regiao: resposta.regiao, atribuicao: resposta.atribuicao };
}
