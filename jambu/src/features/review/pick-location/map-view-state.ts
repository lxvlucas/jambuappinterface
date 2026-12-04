// Câmera do mapa "Onde fica?" (Figma, seção 08, frame C), sem React.
// O MapLibre trabalha com [longitude, latitude]; o app, com { latitude, longitude }.
import type { Ponto } from "@/features/review/new-restaurant-form";

/** Estilo vetorial gratuito do OpenFreeMap (dados do OpenStreetMap; sem chave). A atribuição vem no estilo. */
export const ESTILO_MAPA = "https://tiles.openfreemap.org/styles/liberty";
export const ZOOM_RESTAURANTE = 17;
export const ZOOM_CIDADE = 13;

/** Sem ponto ainda: centro de São Luís. */
const SAO_LUIS: Ponto = { latitude: -2.5307, longitude: -44.3068 };

export type VisaoMapa = { center: [number, number]; zoom: number };

export function visaoInicial(ponto: Ponto | null): VisaoMapa {
  const alvo = ponto ?? SAO_LUIS;
  return { center: [alvo.longitude, alvo.latitude], zoom: ponto ? ZOOM_RESTAURANTE : ZOOM_CIDADE };
}

export function pontoDoCentro(center: readonly [number, number]): Ponto {
  return { latitude: center[1], longitude: center[0] };
}

/** Sem ponto inicial o mapa abre no centro de São Luís: só confirma depois que a pessoa o move (ou usa o GPS). */
export function podeConfirmar(inicial: Ponto | null, moveu: boolean): boolean {
  return inicial !== null || moveu;
}
