import { dishCardWidth, dishCountLabel, draftAverage } from "@/features/review/summary";
import type { Dish } from "@/domain/jambu";

// Tela "Sua avaliação" (Figma "A · Avaliação · review longo").
describe("dishCardWidth", () => {
  // "Prévia de prato: altura 244; largura proporcional à foto entre 176 e 244."
  it("3:4 (retrato): 183", () => {
    expect(dishCardWidth(3, 4)).toBe(183);
  });

  it("quadrada: 244 (o máximo)", () => {
    expect(dishCardWidth(1080, 1080)).toBe(244);
  });

  it("paisagem não passa de 244; retrato muito alto não fica abaixo de 176", () => {
    expect(dishCardWidth(1920, 1080)).toBe(244);
    expect(dishCardWidth(1080, 1920)).toBe(176);
  });

  it("antes de saber o tamanho da foto: 3:4", () => {
    expect(dishCardWidth(0, 0)).toBe(183);
    expect(dishCardWidth(null, null)).toBe(183);
  });
});

describe("dishCountLabel", () => {
  it.each([
    [0, "Nenhum prato"],
    [1, "1 prato"],
    [2, "2 pratos"],
  ])("%s → %s", (count, label) => {
    expect(dishCountLabel(count)).toBe(label);
  });
});

describe("draftAverage", () => {
  const dish = (rating: number, name = "Prato"): Dish => ({ id: `${rating}-${name}`, name, imageUrl: "x", price: null, rating });

  it("média sem arredondar dos pratos prontos (Overall do topo)", () => {
    expect(draftAverage([dish(4.5), dish(3)])).toBe(3.75);
  });

  it("prato ainda sem nota não entra na conta", () => {
    expect(draftAverage([dish(5), dish(0, "")])).toBe(5);
  });

  it("sem prato com nota: null (o medidor fica vazio)", () => {
    expect(draftAverage([])).toBeNull();
    expect(draftAverage([dish(0, "")])).toBeNull();
  });
});
