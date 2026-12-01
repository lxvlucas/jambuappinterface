import { viewfinder } from "@/features/review/camera/viewfinder";

// Visor 3:4 — a mesma proporção da foto que a câmera entrega (sensor 4:3 em retrato), então o que
// aparece no visor é o que entra na foto. Abaixo dele: 30 de respiro, disparo de 72, área segura + 16.
describe("viewfinder", () => {
  it("iPhone do Figma (393 × 852): visor na largura toda, 48 abaixo da área segura", () => {
    expect(viewfinder({ width: 393, height: 852, top: 62, bottom: 34 })).toEqual({
      top: 110,
      left: 0,
      width: 393,
      height: 524,
      shutterTop: 664,
    });
  });

  it("Android de 360 × 800: também cabe na largura toda", () => {
    expect(viewfinder({ width: 360, height: 800, top: 24, bottom: 24 })).toEqual({
      top: 72,
      left: 0,
      width: 360,
      height: 480,
      shutterTop: 582,
    });
  });

  it("tela baixa: o visor encolhe pela altura, fica centralizado e continua 3:4", () => {
    const frame = viewfinder({ width: 360, height: 640, top: 24, bottom: 0 });
    expect(frame).toEqual({ top: 72, left: 11.25, width: 337.5, height: 450, shutterTop: 552 });
    expect(frame.width / frame.height).toBeCloseTo(3 / 4);
  });

  it("o disparo nunca invade a área segura de baixo", () => {
    const frame = viewfinder({ width: 360, height: 640, top: 24, bottom: 0 });
    expect(frame.shutterTop + 72 + 16).toBeLessThanOrEqual(640);
  });
});
