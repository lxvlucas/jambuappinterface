import type { Dish, Meal } from "./jambu";

/**
 * Capa da meal na grade do perfil e do restaurante: o prato User's Choice e, sem ele (ou se ele
 * saiu da meal), o primeiro prato. Meal sem pratos não tem capa.
 */
export function mealCover(meal: Meal): Dish | null {
  return meal.dishes.find((dish) => dish.id === meal.choiceDishId) ?? meal.dishes[0] ?? null;
}

export type MealSort = "recent" | "oldest" | "liked";

/** Contagem com separador de milhar brasileiro ("1.284"). Sem Intl: igual em qualquer motor JS. */
export function formatCount(value: number): string {
  return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Em português a meal é "post": "1 post", "24 posts". */
export const postsLabel = (count: number) => (count === 1 ? "post" : "posts");
