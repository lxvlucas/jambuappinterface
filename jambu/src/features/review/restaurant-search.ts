import { normalizeSearch, type Restaurant } from "@/domain/jambu";

const maxResults = 20;
const maxRecent = 5;

/** 0: o nome começa com o termo · 1: alguma palavra começa · 2: aparece no meio · null: não aparece. */
function rank(name: string, term: string): number | null {
  if (name.startsWith(term)) return 0;
  if (name.split(/\s+/).some((word) => word.startsWith(term))) return 1;
  if (name.includes(term)) return 2;
  return null;
}

/**
 * Busca de restaurante da avaliação: ignora acento e caixa; quem começa com o termo vem antes,
 * depois início de palavra, depois o resto; empates em ordem alfabética. Busca vazia → nada
 * (a tela mostra os recentes).
 */
export function searchRestaurants(catalog: readonly Restaurant[], query: string): Restaurant[] {
  const term = normalizeSearch(query);
  if (!term) return [];
  return catalog
    .map((restaurant) => ({ restaurant, score: rank(normalizeSearch(restaurant.name), term) }))
    .filter((hit): hit is { restaurant: Restaurant; score: number } => hit.score !== null)
    .sort((a, b) => a.score - b.score || a.restaurant.name.localeCompare(b.restaurant.name, "pt-BR"))
    .slice(0, maxResults)
    .map((hit) => hit.restaurant);
}

type MealLike = { restaurant: Restaurant; user: { id: string }; createdAt: string };

/** Restaurantes das minhas meals, do mais recente ao mais antigo, sem repetir (até 5). */
export function recentRestaurants(meals: readonly MealLike[], userId: string): Restaurant[] {
  const seen = new Map<string, Restaurant>();
  [...meals]
    .filter((meal) => meal.user.id === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .forEach((meal) => {
      if (!seen.has(meal.restaurant.id)) seen.set(meal.restaurant.id, meal.restaurant);
    });
  return [...seen.values()].slice(0, maxRecent);
}
