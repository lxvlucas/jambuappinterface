import type { Dish, Meal } from "./jambu";

/**
 * Capa da meal na grade do perfil e do restaurante: o prato User's Choice e, sem ele (ou se ele
 * saiu da meal), o primeiro prato. Meal sem pratos não tem capa.
 */
export function mealCover(meal: Meal): Dish | null {
  return meal.dishes.find((dish) => dish.id === meal.choiceDishId) ?? meal.dishes[0] ?? null;
}

export type MealSort = "recent" | "oldest" | "liked";

const time = (meal: Meal) => Date.parse(meal.createdAt);

/** Filtros do restaurante: mais recentes, mais antigas, mais curtidas (empate: a mais recente). */
export function sortMeals(meals: readonly Meal[], sort: MealSort): Meal[] {
  const list = [...meals];
  if (sort === "oldest") return list.sort((a, b) => time(a) - time(b));
  if (sort === "liked") return list.sort((a, b) => b.stats.likesCount - a.stats.likesCount || time(b) - time(a));
  return list.sort((a, b) => time(b) - time(a));
}

/** Cabeçalho do restaurante: número de avaliações, de pratos avaliados e a média (sem arredondar). */
export function restaurantSummary(meals: readonly Meal[]): { reviews: number; dishes: number; average: number | null } {
  const dishes = meals.flatMap((meal) => meal.dishes);
  const average = dishes.length ? dishes.reduce((sum, dish) => sum + dish.rating, 0) / dishes.length : null;
  return { reviews: meals.length, dishes: dishes.length, average };
}

/** Contagem com separador de milhar brasileiro ("1.284"). Sem Intl: igual em qualquer motor JS. */
export function formatCount(value: number): string {
  return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Em português a meal é "post": "1 post", "24 posts". */
export const postsLabel = (count: number) => (count === 1 ? "post" : "posts");
