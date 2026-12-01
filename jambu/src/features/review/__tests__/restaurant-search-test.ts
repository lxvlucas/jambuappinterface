import { recentRestaurants, searchRestaurants } from "@/features/review/restaurant-search";
import type { Restaurant } from "@/domain/jambu";

const place = (id: string, name: string): Restaurant => ({ id, name, category: "", location: "São Luís · MA" });

const catalog = [
  place("varanda", "Varanda Gastrobar & Parrilla"),
  place("acai", "Açaí do Bené"),
  place("cabana", "Cabana do Sol"),
  place("ikemen", "Ikemen Ramen"),
  place("sol", "Sol & Mar Petiscaria"),
];

describe("searchRestaurants", () => {
  it("busca vazia não lista o catálogo (a tela mostra os recentes)", () => {
    expect(searchRestaurants(catalog, "")).toEqual([]);
    expect(searchRestaurants(catalog, "   ")).toEqual([]);
  });

  it("ignora acento e maiúsculas", () => {
    expect(searchRestaurants(catalog, "ACAI").map((r) => r.id)).toEqual(["acai"]);
    expect(searchRestaurants(catalog, "bené").map((r) => r.id)).toEqual(["acai"]);
  });

  it("quem começa com o termo vem antes; depois início de palavra; depois o resto", () => {
    // "sol": "Sol & Mar" começa com o termo; "Cabana do Sol" tem palavra começando com ele.
    expect(searchRestaurants(catalog, "sol").map((r) => r.id)).toEqual(["sol", "cabana"]);
    // "ar": só no meio de palavras (Varanda, Parrilla, Mar) — entra, mas por último, em ordem alfabética.
    expect(searchRestaurants(catalog, "ar").map((r) => r.id)).toEqual(["sol", "varanda"]);
  });

  it("empate fica em ordem alfabética (pt-BR)", () => {
    const ties = [place("b", "Bistrô Zeca"), place("a", "Bistrô Ana")];
    expect(searchRestaurants(ties, "bistro").map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("devolve no máximo 20", () => {
    const many = Array.from({ length: 30 }, (_, index) => place(`r${index}`, `Restaurante ${index}`));
    expect(searchRestaurants(many, "rest")).toHaveLength(20);
  });
});

describe("recentRestaurants", () => {
  const meal = (restaurant: Restaurant, userId: string, createdAt: string) => ({
    restaurant,
    user: { id: userId },
    createdAt,
  });

  it("restaurantes das minhas meals, do mais recente ao mais antigo, sem repetir", () => {
    const meals = [
      meal(catalog[0], "me", "2026-11-01T12:00:00Z"),
      meal(catalog[3], "me", "2026-11-05T12:00:00Z"),
      meal(catalog[1], "other", "2026-11-07T12:00:00Z"),
      meal(catalog[0], "me", "2026-11-06T12:00:00Z"),
    ];
    expect(recentRestaurants(meals, "me").map((r) => r.id)).toEqual(["varanda", "ikemen"]);
  });

  it("no máximo 5", () => {
    const meals = Array.from({ length: 8 }, (_, index) =>
      meal(place(`r${index}`, `R ${index}`), "me", `2026-11-0${index + 1}T12:00:00Z`),
    );
    expect(recentRestaurants(meals, "me")).toHaveLength(5);
  });
});
