import { feedFor } from "@/domain/feed";
import type { Meal } from "@/domain/jambu";
import { fixtureMeals } from "@/data/fixtures/fixtures";

const base = fixtureMeals[0]!;
const meal = (id: string, userId: string, createdAt: string): Meal => ({
  ...base,
  id,
  createdAt,
  user: { ...base.user, id: userId },
});

const mine = meal("minha", "eu", "2026-11-07T12:00:00Z");
const followed = meal("seguida", "ana", "2026-11-07T10:00:00Z");
const stranger = meal("desconhecida", "bia", "2026-11-07T11:00:00Z");
const meals = [followed, mine, stranger];
const viewer = { currentUserId: "eu", followedIds: ["ana"] };

describe("feedFor", () => {
  it("Para você mostra todas, inclusive as minhas, da mais recente para a mais antiga", () => {
    expect(feedFor(meals, { ...viewer, tab: "forYou" }).map((m) => m.id)).toEqual([
      "minha",
      "desconhecida",
      "seguida",
    ]);
  });

  it("Seguindo mostra só quem eu sigo, sem as minhas", () => {
    expect(feedFor(meals, { ...viewer, tab: "following" }).map((m) => m.id)).toEqual(["seguida"]);
  });

  it("não reordena o array recebido (ele vem do cache)", () => {
    const original = [...meals];
    feedFor(meals, { ...viewer, tab: "forYou" });
    expect(meals).toEqual(original);
  });
});
