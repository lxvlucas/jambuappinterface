import { flashInfo } from "@/features/review/camera/flash";

// Botão de flash da câmera (Figma "A · Câmera"): cada toque passa para o próximo modo.
describe("flashInfo", () => {
  it("começa desligado; o toque leva ao automático", () => {
    expect(flashInfo("off")).toEqual({ next: "auto", label: "Flash desligado" });
  });

  it("automático → ligado", () => {
    expect(flashInfo("auto")).toEqual({ next: "on", label: "Flash automático" });
  });

  it("ligado → desligado (fecha o ciclo)", () => {
    expect(flashInfo("on")).toEqual({ next: "off", label: "Flash ligado" });
  });
});
