import { overallArc } from "@/features/meal/overall-arc";

// Figma "Meal / Overall": arco de 270° aberto embaixo; preenchimento = nota/5.
describe("overallArc", () => {
  it.each([
    [5, 1],
    [3.75, 0.75],
    [2.5, 0.5],
  ])("a nota %s preenche %s do arco", (rating, fraction) => {
    expect(overallArc(rating)).toBeCloseTo(fraction);
  });

  it("sem média (meal sem pratos) o arco fica vazio", () => {
    expect(overallArc(null)).toBe(0);
    expect(overallArc(NaN)).toBe(0);
  });

  it.each([
    [0.2, 0.1],
    [9, 1],
  ])("nota fora de 0,5–5 (%s) é limitada (%s)", (rating, fraction) => {
    expect(overallArc(rating)).toBeCloseTo(fraction);
  });
});
