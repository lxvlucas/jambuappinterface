import { isDishRating, maxDishName, type Dish } from "@/domain/jambu";

export type DishForm = { name: string; rating: number };
export type DishFormErrors = { name?: string; rating?: string };

/** Erros do criar/editar prato, com os textos do Figma. Objeto vazio = pode salvar. */
export function validateDishForm(form: DishForm): DishFormErrors {
  const errors: DishFormErrors = {};
  const name = form.name.trim();
  if (!name) errors.name = "Dê um nome ao prato";
  else if (name.length > maxDishName) errors.name = `Use até ${maxDishName} caracteres.`;
  if (!isDishRating(form.rating)) errors.rating = "escolha uma nota";
  return errors;
}

/** Grava o formulário no prato: nome aparado e nota; id e foto não mudam. */
export function applyDishForm(dish: Dish, form: DishForm): Dish {
  return { ...dish, name: form.name.trim(), rating: form.rating };
}
