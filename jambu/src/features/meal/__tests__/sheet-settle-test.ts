import { settleSheet } from "@/features/meal/sheet-settle";

// Tela de 852: tela cheia em 59 (abaixo da barra de status), 74% em 221,5, fechado em 852.
const stops = [59, 221.5, 852];

describe("settleSheet", () => {
  it("soltar devagar perto dos 74% fica nos 74%", () => {
    expect(settleSheet(240, 50, stops)).toBe(221.5);
  });

  it("arrastou devagar até perto do topo: tela cheia", () => {
    expect(settleSheet(120, -30, stops)).toBe(59);
  });

  it("flick para cima a partir dos 74%: tela cheia", () => {
    expect(settleSheet(215, -1200, stops)).toBe(59);
  });

  it("flick para baixo a partir dos 74%: fecha", () => {
    expect(settleSheet(260, 2000, stops)).toBe(852);
  });

  it("flick para baixo médio a partir da tela cheia: para nos 74% (não fecha de uma vez)", () => {
    expect(settleSheet(70, 1200, stops)).toBe(221.5);
  });

  it("arrastou bem para baixo e soltou devagar: fecha", () => {
    expect(settleSheet(640, 100, stops)).toBe(852);
  });
});
