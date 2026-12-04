import { podeConfirmar, pontoDoCentro, visaoInicial, ZOOM_CIDADE, ZOOM_RESTAURANTE } from "@/features/review/pick-location/map-view-state";

describe("visão inicial do mapa", () => {
  test("com ponto, centra nele (MapLibre usa [longitude, latitude]) e aproxima no restaurante", () => {
    expect(visaoInicial({ latitude: -2.49, longitude: -44.25 })).toEqual({ center: [-44.25, -2.49], zoom: ZOOM_RESTAURANTE });
  });

  test("sem ponto, abre no centro de São Luís com zoom de cidade", () => {
    expect(visaoInicial(null)).toEqual({ center: [-44.3068, -2.5307], zoom: ZOOM_CIDADE });
  });

  test("zoom de restaurante é mais perto que o de cidade", () => {
    expect(ZOOM_RESTAURANTE).toBeGreaterThan(ZOOM_CIDADE);
  });
});

describe("ponto do centro do mapa", () => {
  test("converte [longitude, latitude] para o ponto do app", () => {
    expect(pontoDoCentro([-44.30219, -2.53051])).toEqual({ latitude: -2.53051, longitude: -44.30219 });
  });
});

describe("confirmar o ponto", () => {
  test("sem ponto inicial, só depois de a pessoa mover o mapa (não grava o centro de São Luís)", () => {
    expect(podeConfirmar(null, false)).toBe(false);
    expect(podeConfirmar(null, true)).toBe(true);
  });

  test("com ponto inicial (GPS ou ponto anterior), pode confirmar direto", () => {
    expect(podeConfirmar({ latitude: -2.49, longitude: -44.25 }, false)).toBe(true);
  });
});
