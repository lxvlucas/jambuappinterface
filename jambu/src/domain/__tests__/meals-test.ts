import { formatCount, mealCover, postsLabel } from "@/domain/meals";
import type { Dish, Meal } from "@/domain/jambu";

const dish = (id: string, rating: number): Dish => ({ id, name: id, imageUrl: `file:///${id}.jpg`, price: null, rating });

const meal = (id: string, overrides: Partial<Meal> = {}): Meal =>
  ({
    id,
    createdAt: "2026-11-01T12:00:00Z",
    timeAgo: "",
    user: { id: "u1", name: "Lucas", username: "@lucas", avatarUrl: "", bio: "" },
    restaurant: { id: "r1", name: "Varanda", category: "", location: "" },
    dishes: [dish(`${id}-a`, 4), dish(`${id}-b`, 5)],
    review: "ok",
    choiceDishId: null,
    stats: { likesCount: 0, commentsCount: 0, savesCount: 0, sharesCount: 0 },
    comments: [],
    ...overrides,
  }) as Meal;

describe("mealCover · capa da meal no perfil e no restaurante", () => {
  it("é o prato User's Choice", () => {
    expect(mealCover(meal("m", { choiceDishId: "m-b" }))?.id).toBe("m-b");
  });

  it("sem User's Choice, é o primeiro prato", () => {
    expect(mealCover(meal("m"))?.id).toBe("m-a");
  });

  it("User's Choice que não existe mais na meal: o primeiro prato", () => {
    expect(mealCover(meal("m", { choiceDishId: "sumiu" }))?.id).toBe("m-a");
  });

  it("meal sem pratos: sem capa", () => {
    expect(mealCover(meal("m", { dishes: [] }))).toBeNull();
  });
});

describe("formatCount e postsLabel", () => {
  it.each([
    [0, "0"],
    [96, "96"],
    [1284, "1.284"],
    [1000000, "1.000.000"],
  ])("%s → %s (separador de milhar brasileiro)", (value, text) => {
    expect(formatCount(value)).toBe(text);
  });

  it("post no singular e no plural (em português, meal é post)", () => {
    expect(postsLabel(1)).toBe("post");
    expect(postsLabel(0)).toBe("posts");
    expect(postsLabel(24)).toBe("posts");
  });
});
