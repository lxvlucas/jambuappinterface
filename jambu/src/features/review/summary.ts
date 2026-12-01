import { isDishRating, type Dish } from "@/domain/jambu";

// Figma "Jambu / Prato": altura 244; largura proporcional à foto entre 176 e 244.
export const dishCardHeight = 244;
const minWidth = 176;
const maxWidth = 244;
const portrait = 3 / 4;

/** Largura do card do prato para uma foto `width × height` (3:4 enquanto o tamanho não chega). */
export function dishCardWidth(width: number | null, height: number | null): number {
  const ratio = width && height ? width / height : portrait;
  return Math.round(Math.min(maxWidth, Math.max(minWidth, dishCardHeight * ratio)));
}

/** "Nenhum prato", "1 prato", "N pratos". */
export function dishCountLabel(count: number): string {
  if (count === 0) return "Nenhum prato";
  return count === 1 ? "1 prato" : `${count} pratos`;
}

/** Overall do rascunho: média (sem arredondar) dos pratos que já têm nota; null sem nenhum. */
export function draftAverage(dishes: readonly Dish[]): number | null {
  const rated = dishes.filter((dish) => isDishRating(dish.rating));
  if (rated.length === 0) return null;
  return rated.reduce((sum, dish) => sum + dish.rating, 0) / rated.length;
}
