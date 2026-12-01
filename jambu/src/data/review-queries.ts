import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Restaurant, ReviewDraft } from "@/domain/jambu";
import { feedKeys } from "./feed-queries";
import { mealKeys } from "./meal-queries";
import { repository } from "./repository";

// Região do catálogo de restaurantes (Grande São Luís). Sem GPS no MVP: é um rótulo fixo.
const catalogArea = "São Luís, MA";

export type RestaurantPicker = {
  area: string;
  catalog: Restaurant[];
  /** Minhas meals (só o necessário) para montar os restaurantes recentes. */
  myMeals: { restaurant: Restaurant; user: { id: string }; createdAt: string }[];
  userId: string;
};

async function loadPicker(): Promise<RestaurantPicker> {
  const state = repository.getSnapshot();
  return {
    area: catalogArea,
    catalog: state.restaurants,
    myMeals: state.meals.filter((meal) => meal.user.id === state.currentUser.id),
    userId: state.currentUser.id,
  };
}

/** Dados do passo "Onde foi essa experiência?": catálogo e minhas meals. */
export function useRestaurantPicker() {
  return useQuery({ queryKey: ["review", "restaurant-picker"], queryFn: loadPicker });
}

/**
 * Publica a avaliação. O post entra no feed na hora (moderação acontece depois, sem a pessoa ver).
 * Atualiza o feed e as meals. O botão usa isPending para bloquear o envio duplo.
 */
export function usePublishMeal() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: ReviewDraft) => repository.publish(draft),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: feedKeys.all }),
        client.invalidateQueries({ queryKey: mealKeys.all }),
        // O post novo entra no meu perfil e na página do restaurante.
        client.invalidateQueries({ queryKey: ["profile"] }),
        client.invalidateQueries({ queryKey: ["restaurant"] }),
        client.invalidateQueries({ queryKey: ["eatlist"] }),
        client.invalidateQueries({ queryKey: ["explore"] }),
      ]),
  });
}
