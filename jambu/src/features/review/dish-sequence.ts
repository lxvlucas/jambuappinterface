import { isDishRating, type Dish } from "@/domain/jambu";

/** Prato ainda por preencher: sem nome ou sem nota válida (acabou de nascer de uma foto). */
export const isPending = (dish: Dish) => !dish.name.trim() || !isDishRating(dish.rating);

/**
 * Onde este prato está na sequência de criação: posição/total ("1 de 2", na ordem do rascunho) e
 * o id do próximo pendente — primeiro os que vêm depois dele, depois os de antes. null = acabou.
 */
export function dishSequence(dishes: readonly Dish[], id: string): { position: number; total: number; next: string | null } {
  const index = dishes.findIndex((dish) => dish.id === id);
  const after = index === -1 ? dishes : dishes.slice(index + 1);
  const before = index === -1 ? [] : dishes.slice(0, index);
  const next = [...after, ...before].find((dish) => dish.id !== id && isPending(dish));
  return { position: index + 1, total: dishes.length, next: next?.id ?? null };
}

/** Primeiro prato pendente (a galeria e a câmera abrem a criação por ele), ou null. */
export function firstPendingDish(dishes: readonly Dish[]): string | null {
  return dishes.find(isPending)?.id ?? null;
}
