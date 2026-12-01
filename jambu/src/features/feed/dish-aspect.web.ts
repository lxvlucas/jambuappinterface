import type { Dish } from "@/domain/jambu";

// Web fica para depois do mobile: o react-native-web não tem Image.resolveAssetSource.
// Usa o tamanho guardado no prato; sem ele, photoRow usa 3:4.
export function dishAspect(dish: Dish): number | null {
  return dish.photo ? dish.photo.height / dish.photo.width : null;
}
