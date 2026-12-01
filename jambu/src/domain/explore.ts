import { normalizeSearch, type Meal, type Person, type Restaurant } from "./jambu";

const week = 7 * 24 * 60 * 60 * 1000;
const time = (meal: Meal) => Date.parse(meal.createdAt);
const byLikes = (a: Meal, b: Meal) => b.stats.likesCount - a.stats.likesCount || time(b) - time(a);

/**
 * "Em alta esta semana" (Explorar): as meals dos últimos 7 dias por curtidas (empate: a mais
 * recente). Semana com menos de `count`: completa com as mais curtidas de antes, sem repetir.
 */
export function trending(meals: readonly Meal[], now: number, count: number): Meal[] {
  const recent = meals.filter((meal) => now - time(meal) <= week).sort(byLikes);
  const older = meals.filter((meal) => now - time(meal) > week).sort(byLikes);
  return [...recent, ...older.slice(0, Math.max(0, count - recent.length))].slice(0, Math.max(count, recent.length));
}

/**
 * Quão bem `text` casa com o termo (já normalizado ou não): 0 começa com ele, 1 alguma palavra
 * começa, 2 aparece no meio, null não aparece. Sem acento nem caixa.
 */
export function matchRank(text: string, term: string): number | null {
  const haystack = normalizeSearch(text);
  const needle = normalizeSearch(term);
  if (!needle) return null;
  if (haystack.startsWith(needle)) return 0;
  if (haystack.split(/\s+/).some((word) => word.startsWith(needle))) return 1;
  if (haystack.includes(needle)) return 2;
  return null;
}

const maxResults = 20;
const best = (...ranks: (number | null)[]) => {
  const valid = ranks.filter((rank): rank is number => rank !== null);
  return valid.length ? Math.min(...valid) : null;
};

/** Busca do Explorar: pratos (as meals que os têm), restaurantes e pessoas. Melhor rank primeiro. */
export function searchExplore(
  query: string,
  data: { meals: readonly Meal[]; restaurants: readonly Restaurant[]; people: readonly Person[] },
): { dishes: Meal[]; restaurants: Restaurant[]; people: Person[] } {
  const term = query.trim().replace(/^@/, "");
  if (!normalizeSearch(term)) return { dishes: [], restaurants: [], people: [] };

  const dishes = data.meals
    .map((meal) => ({ meal, rank: best(...meal.dishes.map((dish) => matchRank(dish.name, term))) }))
    .filter((hit): hit is { meal: Meal; rank: number } => hit.rank !== null)
    .sort((a, b) => a.rank - b.rank || time(b.meal) - time(a.meal))
    .map((hit) => hit.meal);

  const restaurants = data.restaurants
    .map((restaurant) => ({ restaurant, rank: matchRank(restaurant.name, term) }))
    .filter((hit): hit is { restaurant: Restaurant; rank: number } => hit.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.restaurant.name.localeCompare(b.restaurant.name, "pt-BR"))
    .map((hit) => hit.restaurant);

  const people = data.people
    .map((person) => ({ person, rank: best(matchRank(person.name, term), matchRank(person.username.replace(/^@/, ""), term)) }))
    .filter((hit): hit is { person: Person; rank: number } => hit.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.person.name.localeCompare(b.person.name, "pt-BR"))
    .map((hit) => hit.person);

  return { dishes: dishes.slice(0, maxResults), restaurants: restaurants.slice(0, maxResults), people: people.slice(0, maxResults) };
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Linha da lista na Eatlist: "8 itens · 5 posts, 3 restaurantes" (em português, meal é post). */
export function listSummary(meals: number, restaurants: number): string {
  const total = meals + restaurants;
  if (total === 0) return "Nenhum item";
  const parts = [
    meals ? plural(meals, "post", "posts") : null,
    restaurants ? plural(restaurants, "restaurante", "restaurantes") : null,
  ].filter(Boolean);
  return `${plural(total, "item", "itens")} · ${parts.join(", ")}`;
}

/** Bairro a partir do endereço do restaurante ("Bela Vista, São Paulo - SP" → "Bela Vista"). */
export function neighborhoodOf(location: string): string {
  return location.split(",")[0]!.trim();
}
