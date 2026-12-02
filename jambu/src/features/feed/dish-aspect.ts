import type { Dish } from "@/domain/jambu";

/**
 * Proporção (altura ÷ largura) da foto do prato, sem carregar a imagem: o tamanho guardado no prato (a API manda
 * largura/altura da foto; galeria, câmera e seletor entregam ao escolher). Sem ele, null (photoRow usa 3:4).
 */
export function dishAspect(dish: Dish): number | null {
  return dish.photo ? dish.photo.height / dish.photo.width : null;
}
