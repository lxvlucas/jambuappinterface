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

/** Sem ponto inicial o mapa abre no centro de São Luís: só confirma depois que a pessoa o move (ou usa o GPS). */
export function podeConfirmar(inicial: Ponto | null, moveu: boolean): boolean {
  return inicial !== null || moveu;
}
