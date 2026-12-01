import { ratingBand } from "@/domain/rating-band";

describe("ratingBand", () => {
  it.each([
    [0.5, 1],
    [1, 1],
    [1.5, 2],
    [2, 2],
    [2.5, 3],
    [3, 3],
    [3.5, 4],
    [4, 4],
    [4.5, 5],
    [5, 5],
  ])("nota de prato %s fica na faixa %s", (rating, band) => {
    expect(ratingBand(rating)).toBe(band);
  });

  it.each([
    [1.49, 1],
    [3.25, 3],
    [3.5, 4],
    [3.77, 4],
    [4.49, 4],
  ])("média de meal %s vai para a faixa mais próxima (%s)", (rating, band) => {
    expect(ratingBand(rating)).toBe(band);
  });

  it.each([
    [0, 1],
    [0.2, 1],
    [-3, 1],
    [7, 5],
    [NaN, 1],
  ])("valor fora de 0,5–5 (%s) fica numa faixa válida (%s)", (rating, band) => {
    expect(ratingBand(rating)).toBe(band);
  });
});
