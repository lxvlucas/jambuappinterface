import { listSummary, matchRank, neighborhoodOf, searchExplore, trending } from "@/domain/explore";
import type { Dish, Meal, Person, Restaurant } from "@/domain/jambu";

const person = (id: string, name: string, username: string): Person => ({ id, name, username, avatarUrl: "", bio: "" });
const place = (id: string, name: string): Restaurant => ({ id, name, category: "", location: "Centro, São Luís - MA" });
const dish = (id: string, name: string): Dish => ({ id, name, imageUrl: "x", price: null, rating: 4 });
const meal = (id: string, createdAt: string, likes: number, dishes: Dish[] = [dish(`${id}-d`, "Prato")]): Meal =>
  ({
    id,
    createdAt,
    timeAgo: "",
    user: person("u", "Lucas", "@lucas"),
    restaurant: place("r", "Varanda"),
    dishes,
    review: "ok",
    choiceDishId: null,
    stats: { likesCount: likes, commentsCount: 0, savesCount: 0, sharesCount: 0 },
    comments: [],
  }) as Meal;

const now = Date.parse("2026-11-08T12:00:00Z");
const ids = (list: readonly { id: string }[]) => list.map((item) => item.id);

describe("trending · Em alta esta semana", () => {
  it("as da semana, por curtidas (empate: a mais recente)", () => {
    const meals = [
      meal("a", "2026-11-07T12:00:00Z", 10),
      meal("b", "2026-11-05T12:00:00Z", 50),
      meal("c", "2026-11-06T12:00:00Z", 10),
      meal("antiga", "2026-10-01T12:00:00Z", 999),
    ];
    expect(ids(trending(meals, now, 3))).toEqual(["b", "a", "c"]);
  });

  it("semana com poucas: completa com as mais curtidas de antes, depois das da semana", () => {
    const meals = [
      meal("semana", "2026-11-07T12:00:00Z", 1),
      meal("velha-top", "2026-10-01T12:00:00Z", 900),
      meal("velha", "2026-10-02T12:00:00Z", 100),
    ];
    expect(ids(trending(meals, now, 3))).toEqual(["semana", "velha-top", "velha"]);
  });

  it("nunca repete nem passa do mínimo pedido quando há sobra", () => {
    const meals = [meal("a", "2026-10-01T12:00:00Z", 3), meal("b", "2026-10-02T12:00:00Z", 2)];
    expect(ids(trending(meals, now, 6))).toEqual(["a", "b"]);
  });
});

describe("matchRank", () => {
  it.each([
    ["Pão de Queijo", "pao", 0],
    ["Coxinha de frango", "frango", 1],
    ["Hambúrguer", "burg", 2],
    ["Pizza", "sushi", null],
  ])("%s com %s → %s (sem acento nem caixa)", (text, term, rank) => {
    expect(matchRank(text, term)).toBe(rank);
  });
});

describe("searchExplore", () => {
  const data = {
    meals: [
      meal("m1", "2026-10-01T12:00:00Z", 1, [dish("d1", "Pão de queijo"), dish("d2", "Café")]),
      meal("m2", "2026-10-02T12:00:00Z", 1, [dish("d3", "Coxinha de queijo")]),
      meal("m3", "2026-10-03T12:00:00Z", 1, [dish("d4", "Pizza")]),
    ],
    restaurants: [place("r1", "Queijaria do Centro"), place("r2", "Varanda")],
    people: [person("p1", "Queila Sousa", "@queila"), person("p2", "Davi", "@davi_queijo")],
  };

  it("busca vazia: nada", () => {
    expect(searchExplore("  ", data)).toEqual({ dishes: [], restaurants: [], people: [] });
  });

  it("pratos: meals que têm o prato, quem começa com o termo primeiro", () => {
    expect(ids(searchExplore("quei", data).dishes)).toEqual(["m2", "m1"]);
    expect(ids(searchExplore("pao", data).dishes)).toEqual(["m1"]);
  });

  it("restaurantes pelo nome", () => {
    expect(ids(searchExplore("QUEIJ", data).restaurants)).toEqual(["r1"]);
  });

  it("pessoas pelo nome ou pelo @ (sem o @)", () => {
    expect(ids(searchExplore("quei", data).people)).toEqual(["p1", "p2"]);
    expect(ids(searchExplore("@davi", data).people)).toEqual(["p2"]);
  });
});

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
