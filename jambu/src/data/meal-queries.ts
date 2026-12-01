import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MealView } from "./feed-queries";
import { repository } from "./repository";

export type MealDetail = MealView & {
  /** Foto de quem está vendo, para a barra de comentário. */
  viewerAvatarUrl: string | null;
};

export const mealKeys = {
  all: ["meal"] as const,
  detail: (id: string) => ["meal", id] as const,
};

async function loadMeal(id: string): Promise<MealDetail | null> {
  const state = repository.getSnapshot();
  const meal = state.meals.find((candidate) => candidate.id === id);
  if (!meal) return null;
  return {
    meal,
    liked: state.likedIds.includes(meal.id),
    saved: state.savedMealIds.includes(meal.id),
    following: state.followedIds.includes(meal.user.id),
    mine: meal.user.id === state.currentUser.id,
    viewerAvatarUrl: state.currentUser.avatarUrl || null,
  };
}

/** null em `data` = a meal não existe (ou foi removida pela moderação). */
export function useMeal(id: string) {
  return useQuery({ queryKey: mealKeys.detail(id), queryFn: () => loadMeal(id) });
}

type NewComment = { mealId: string; text: string; parentId?: string };

/** Publica um comentário (ou resposta, com parentId). Atualiza o post e a contagem no feed. */
export function useAddComment() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ mealId, text, parentId }: NewComment) => repository.addComment(mealId, text, parentId),
    onSettled: () => client.invalidateQueries(),
  });
}

export function useToggleFollow() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => repository.toggleFollow(userId),
    // Seguir muda o Post e a aba Seguindo do feed.
    onSettled: () => client.invalidateQueries(),
  });
}
