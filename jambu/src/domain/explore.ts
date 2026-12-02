// Textos das linhas da Eatlist e dos restaurantes. "Em alta" e a busca do Explorar vêm da API (fase 5d-2).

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
