// Região do mapa "Onde fica?" (Figma, seção 08, frame C), sem React. Google Maps (react-native-maps):
// o mapa trabalha com região (centro + quanto mostra em graus); o app, com o ponto { latitude, longitude }.
import type { Ponto } from "@/features/review/new-restaurant-form";

/** ~500 m de altura na tela: dá para ver a quadra do restaurante. */
export const DELTA_RESTAURANTE = 0.005;
/** ~9 km: a ilha de São Luís inteira, para a pessoa achar o bairro. */
export const DELTA_CIDADE = 0.08;

/** Sem ponto ainda: centro de São Luís. */
const SAO_LUIS: Ponto = { latitude: -2.5307, longitude: -44.3068 };

export type RegiaoMapa = Ponto & { latitudeDelta: number; longitudeDelta: number };

export function regiaoInicial(ponto: Ponto | null): RegiaoMapa {
  const delta = ponto ? DELTA_RESTAURANTE : DELTA_CIDADE;
  return { ...(ponto ?? SAO_LUIS), latitudeDelta: delta, longitudeDelta: delta };
}

export function pontoDaRegiao(regiao: RegiaoMapa): Ponto {
  return { latitude: regiao.latitude, longitude: regiao.longitude };
}

/** Altura da caixa "Marcar no mapa" (Figma 08 · B2/B3), com e sem ponto. */
export const ALTURA_MINIATURA = 150;

/** ~300 m na caixa de 150 px da tela "Adicionar restaurante": dá para reconhecer as ruas em volta do pino. */
export const DELTA_MINIATURA = 0.003;

/** Região da miniatura do ponto confirmado (mapa estático, sem gestos). */
export function regiaoMiniatura(ponto: Ponto): RegiaoMapa {
  return { ...ponto, latitudeDelta: DELTA_MINIATURA, longitudeDelta: DELTA_MINIATURA };
}

/** A caixa inteira é um botão: o leitor de tela ouve o endereço (se houver) e o que o toque faz. */
export function rotuloMiniatura(endereco: string | null): string {
  return endereco ? `Ponto marcado no mapa: ${endereco}. Trocar ponto` : "Ponto marcado no mapa. Trocar ponto";
}

/** Linha de endereço da miniatura (Android e web): sem endereço e sem busca, a linha some. */
export function linhaEndereco(endereco: string | null, buscando: boolean): string | null {
  return endereco ?? (buscando ? "Buscando endereço…" : null);
}

/** Pino do Figma (21,12 × 26,4, ponta embaixo), igual no Android e no web. */
export const PINO_MINIATURA = { largura: 21, altura: 26 };

/** Sem ponto inicial o mapa abre no centro de São Luís: só confirma depois que a pessoa o move (ou usa o GPS). */
export function podeConfirmar(inicial: Ponto | null, moveu: boolean): boolean {
  return inicial !== null || moveu;
}
