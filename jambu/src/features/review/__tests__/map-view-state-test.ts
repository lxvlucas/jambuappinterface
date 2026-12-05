import {
  DELTA_CIDADE,
  DELTA_MINIATURA,
  DELTA_RESTAURANTE,
  linhaEndereco,
  podeConfirmar,
  pontoDaRegiao,
  regiaoInicial,
  regiaoMiniatura,
  rotuloMiniatura,
} from "@/features/review/pick-location/map-view-state";

describe("miniatura do ponto confirmado", () => {
  test("centra no ponto, mais perto que o mapa de escolher (a caixa é pequena)", () => {
    expect(regiaoMiniatura({ latitude: -2.4931, longitude: -44.2468 })).toEqual({
      latitude: -2.4931,
      longitude: -44.2468,
      latitudeDelta: DELTA_MINIATURA,
      longitudeDelta: DELTA_MINIATURA,
    });
    expect(DELTA_MINIATURA).toBeLessThan(DELTA_RESTAURANTE);
  });

  test("leitor de tela: diz o endereço quando há e o que o toque faz", () => {
    expect(rotuloMiniatura("Av. Litorânea, 8 - Quintas do Calhau")).toBe(
      "Ponto marcado no mapa: Av. Litorânea, 8 - Quintas do Calhau. Trocar ponto",
    );
    expect(rotuloMiniatura(null)).toBe("Ponto marcado no mapa. Trocar ponto");
  });

  test("linha do endereço: endereço quando chegou, aviso enquanto busca, nada se falhou", () => {
    expect(linhaEndereco("Rua Grande, 120 - Centro", false)).toBe("Rua Grande, 120 - Centro");
    expect(linhaEndereco(null, true)).toBe("Buscando endereço…");
    expect(linhaEndereco(null, false)).toBeNull();
  });
});

describe("região inicial do mapa", () => {
  test("com ponto, centra nele e aproxima no restaurante", () => {
    expect(regiaoInicial({ latitude: -2.49, longitude: -44.25 })).toEqual({
      latitude: -2.49,
      longitude: -44.25,
      latitudeDelta: DELTA_RESTAURANTE,
      longitudeDelta: DELTA_RESTAURANTE,
    });
  });

  test("sem ponto, abre no centro de São Luís mostrando a cidade", () => {
    expect(regiaoInicial(null)).toEqual({
      latitude: -2.5307,
      longitude: -44.3068,
      latitudeDelta: DELTA_CIDADE,
      longitudeDelta: DELTA_CIDADE,
    });
  });

  test("restaurante é mais perto que a cidade", () => {
    expect(DELTA_RESTAURANTE).toBeLessThan(DELTA_CIDADE);
  });
});

describe("ponto do centro do mapa", () => {
  test("a região que o mapa devolve vira o ponto do app, sem os deltas", () => {
    expect(pontoDaRegiao({ latitude: -2.53051, longitude: -44.30219, latitudeDelta: 0.01, longitudeDelta: 0.01 })).toEqual({
      latitude: -2.53051,
      longitude: -44.30219,
    });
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
