import { rubberBand, settlePage, shouldDismiss } from "@/features/media/viewer-gestures";

describe("rubberBand", () => {
  it("dentro dos limites, o valor passa direto", () => {
    expect(rubberBand(2.5, 1, 4)).toBe(2.5);
  });

  it("abaixo do mínimo resiste: a pinça encolhe só um pouco além de 1×", () => {
    expect(rubberBand(0.8, 1, 4)).toBeCloseTo(0.93);
  });

  it("acima do máximo resiste: passar de 4× rende só 35% do excesso", () => {
    expect(rubberBand(5, 1, 4)).toBeCloseTo(4.35);
  });
});

const width = 393;
const height = 852;

describe("shouldDismiss", () => {
  it("descer pouco e devagar devolve a foto ao lugar", () => {
    expect(shouldDismiss(120, 200, height)).toBe(false);
  });

  it("descer um quarto da tela fecha", () => {
    expect(shouldDismiss(214, 100, height)).toBe(true);
  });

  it("um flick para baixo fecha mesmo com pouco arraste", () => {
    expect(shouldDismiss(60, 900, height)).toBe(true);
  });

  it("arrastar para cima nunca fecha, nem rápido", () => {
    expect(shouldDismiss(-300, -1200, height)).toBe(false);
    expect(shouldDismiss(-20, 900, height)).toBe(false);
  });
});

describe("settlePage", () => {
  it("arraste curto e devagar volta para a mesma foto", () => {
    expect(settlePage(1, -80, -100, width, 3)).toBe(1);
    expect(settlePage(1, 80, 100, width, 3)).toBe(1);
  });

  it("arrastar mais da metade passa de foto (esquerda = próxima, direita = anterior)", () => {
    expect(settlePage(1, -200, -50, width, 3)).toBe(2);
    expect(settlePage(1, 200, 50, width, 3)).toBe(0);
  });

  it("um flick rápido passa de foto mesmo com arraste curto, no sentido do flick", () => {
    expect(settlePage(1, -40, -900, width, 3)).toBe(2);
    expect(settlePage(1, -40, 900, width, 3)).toBe(0);
  });

  it("não passa da primeira nem da última foto", () => {
    expect(settlePage(0, 250, 900, width, 3)).toBe(0);
    expect(settlePage(2, -250, -900, width, 3)).toBe(2);
  });
});
