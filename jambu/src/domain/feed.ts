import type { Meal } from "./jambu";

export type FeedTab = "forYou" | "following";

export type FeedViewer = {
  tab: FeedTab;
  currentUserId: string;
  followedIds: readonly string[];
};

/** Para você: todas, inclusive as minhas. Seguindo: só quem eu sigo, sem as minhas. Mais recente primeiro. */
export function feedFor(meals: readonly Meal[], viewer: FeedViewer): Meal[] {
  const visible =
    viewer.tab === "forYou"
      ? meals
      : meals.filter(
          (meal) =>
            meal.user.id !== viewer.currentUserId && viewer.followedIds.includes(meal.user.id),
        );
  return [...visible].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
