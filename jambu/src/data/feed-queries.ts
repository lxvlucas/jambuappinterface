import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { feedFor, type FeedTab } from "@/domain/feed";
import type { Meal } from "@/domain/jambu";
import { mealKeys } from "./meal-queries";
import { repository } from "./repository";

/** Uma meal do ponto de vista de quem vê: curtiu, salvou, segue o autor, é sua. */
export type MealView = { meal: Meal; liked: boolean; saved: boolean; following: boolean; mine: boolean };
export type FeedItem = MealView;

export const feedKeys = {
  all: ["feed"] as const,
  tab: (tab: FeedTab) => ["feed", tab] as const,
};

async function loadFeed(tab: FeedTab): Promise<FeedItem[]> {
  const state = repository.getSnapshot();
  return feedFor(state.meals, {
    tab,
    currentUserId: state.currentUser.id,
    followedIds: state.followedIds,
  }).map((meal) => ({
    meal,
    liked: state.likedIds.includes(meal.id),
    saved: state.savedMealIds.includes(meal.id),
    following: state.followedIds.includes(meal.user.id),
    mine: meal.user.id === state.currentUser.id,
  }));
}

export function useFeed(tab: FeedTab) {
  return useQuery({ queryKey: feedKeys.tab(tab), queryFn: () => loadFeed(tab) });
}

function useFeedMutation(action: (mealId: string) => Promise<void>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    // Curtir/salvar aparece no feed, no post, no perfil e no restaurante ("mais curtidas").
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: feedKeys.all }),
        client.invalidateQueries({ queryKey: mealKeys.all }),
        client.invalidateQueries({ queryKey: ["profile"] }),
        client.invalidateQueries({ queryKey: ["restaurant"] }),
        client.invalidateQueries({ queryKey: ["eatlist"] }),
        client.invalidateQueries({ queryKey: ["explore"] }),
      ]),
  });
}

export const useToggleLike = () => useFeedMutation((id) => repository.toggleLike(id));
export const useToggleSave = () => useFeedMutation((id) => repository.toggleMeal(id));
