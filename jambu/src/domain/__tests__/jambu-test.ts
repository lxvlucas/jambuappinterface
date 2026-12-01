import {
  averageRating,
  formatMealRating,
  starFractions,
  validateReview,
  type Dish,
  type ReviewDraft,
} from "@/domain/jambu";
import { fixtureMeals } from "@/data/fixtures/fixtures";

const dish: Dish = {
  id: "test-dish",
  name: "Prato de teste",
  imageUrl: "file:///local-example.jpg",
  rating: 3.5,
  price: null,
};
const valid: ReviewDraft = {
  restaurantId: "rest-01",
  dishes: [dish],
  review: "Uma opinião específica.",
  choiceDishId: dish.id,
};

describe("starFractions", () => {
  it.each([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5])(
    "representa %s com 5 estrelas inteiras, meias ou vazias",
    (value) => {
      const fractions = starFractions(value);
      expect(fractions).toHaveLength(5);
      expect(fractions.reduce((sum, f) => sum + f, 0)).toBe(value);
      expect(fractions.every((f) => [0, 0.5, 1].includes(f))).toBe(true);
    },
  );

  it("preserva notas fracionárias", () => {
    expect(starFractions(4.8).reduce((sum, f) => sum + f, 0)).toBeCloseTo(4.8);
  });
});

describe("averageRating", () => {
  const meal = fixtureMeals[0]!;

  it("é a média das notas dos pratos, sem arredondar", () => {
    const dishes = [3.5, 4, 4].map((rating, index) => ({ ...dish, id: `d${index}`, rating }));
    expect(averageRating({ ...meal, dishes })).toBeCloseTo(11.5 / 3);
  });

  it("sem pratos não há média (null, não NaN): o medidor Overall fica vazio", () => {
    expect(averageRating({ ...meal, dishes: [] })).toBeNull();
  });
});

describe("formatMealRating", () => {
  it.each([
    [3.766, "3,77"],
    [3.75, "3,75"],
    [4, "4,00"],
    [3.5, "3,50"],
    [4.125, "4,13"], // 8 pratos: 4,5 ×4 + 4 ×1 + 3,5 ×3 = 33 → 33 / 8
  ])("mostra a média %s como %s", (average, text) => {
    expect(formatMealRating(average)).toBe(text);
  });
});

describe("validateReview", () => {
  it("aceita um rascunho completo", () => {
    expect(validateReview(valid)).toBeNull();
  });

  it.each(fixtureMeals.map((meal) => [meal.id, meal] as const))(
    "aceita a fixture %s",
    (_id, meal) => {
      expect(
        validateReview({
          restaurantId: meal.restaurant.id,
          dishes: meal.dishes,
          review: meal.review,
          choiceDishId: null,
        }),
      ).toBeNull();
    },
  );

  it.each([0, 5.5, NaN])("recusa a nota %s", (rating) => {
    expect(validateReview({ ...valid, dishes: [{ ...dish, rating }] })).not.toBeNull();
  });

  it("recusa nota fora do passo de meia estrela", () => {
    expect(validateReview({ ...valid, dishes: [{ ...dish, rating: 3.7 }] })).not.toBeNull();
    expect(validateReview({ ...valid, dishes: [{ ...dish, rating: 0.5 }] })).toBeNull();
  });

  it("a crítica é obrigatória (só espaços não contam)", () => {
    expect(validateReview({ ...valid, review: "   " })).toBe("Escreva a crítica para compartilhar.");
  });

  // Limites da API (decisão 7 de 01/12): até 50 pratos (uma foto por prato), nome até 150, crítica até 10.000.
  it("segue os limites da API", () => {
    const dishes = Array.from({ length: 51 }, (_, index) => ({ ...dish, id: index === 0 ? dish.id : `dish-${index}` }));
    expect(validateReview({ ...valid, dishes })).toBe("Você pode avaliar até 50 pratos por publicação.");
    expect(validateReview({ ...valid, dishes: dishes.slice(0, 50) })).toBeNull();
    expect(validateReview({ ...valid, dishes: [{ ...dish, name: "a".repeat(151) }] })).not.toBeNull();
    expect(validateReview({ ...valid, review: "a".repeat(10_001) })).toBe(
      "Sua crítica pode ter até 10.000 caracteres.",
    );
    expect(validateReview({ ...valid, review: "a".repeat(10_000) })).toBeNull();
  });

  it("recusa prato sem foto, prato repetido e selo de prato ausente", () => {
    expect(validateReview({ ...valid, dishes: [{ ...dish, imageUrl: "" }] })).not.toBeNull();
    expect(validateReview({ ...valid, dishes: [dish, dish] })).not.toBeNull();
    expect(validateReview({ ...valid, choiceDishId: "missing-dish" })).not.toBeNull();
  });
});
