import { listSummary, neighborhoodOf } from "@/domain/explore";

describe("listSummary · linha da lista na Eatlist", () => {
  it.each([
    [5, 3, "8 itens · 5 posts, 3 restaurantes"],
    [4, 0, "4 itens · 4 posts"],
    [0, 2, "2 itens · 2 restaurantes"],
    [0, 1, "1 item · 1 restaurante"],
    [1, 0, "1 item · 1 post"],
    [0, 0, "Nenhum item"],
  ])("%s posts e %s restaurantes → %s", (meals, restaurants, text) => {
    expect(listSummary(meals, restaurants)).toBe(text);
  });
});

describe("neighborhoodOf", () => {
  it.each([
    ["Bela Vista, São Paulo - SP", "Bela Vista"],
    ["Calhau", "Calhau"],
    ["  Renascença , São Luís", "Renascença"],
    ["", ""],
  ])("%p → %p", (location, neighborhood) => {
    expect(neighborhoodOf(location)).toBe(neighborhood);
  });
});
