import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Meal } from "@/domain/jambu";
import { notificationSections, shortTimeAgo, type NotificationRow } from "@/domain/notifications";
import { repository } from "./repository";

export const notificationKeys = { all: ["notifications"] as const };

/** Linha pronta para a tela: o post (miniatura e restaurante) e se já sigo quem me seguiu. */
export type NotificationItem = NotificationRow & { meal: Meal | null; following: boolean; time: string };
export type NotificationsPage = {
  sections: { title: string; items: NotificationItem[] }[];
  unread: boolean;
};

async function loadNotifications(): Promise<NotificationsPage> {
  const state = repository.getSnapshot();
  const now = Date.now();
  const sections = notificationSections(state.notifications, now);
  return {
    unread: state.notifications.some((item) => !item.read),
    sections: sections.map((section) => ({
      title: section.title,
      items: section.rows.map((row) => ({
        ...row,
        meal: row.mealId ? (state.meals.find((meal) => meal.id === row.mealId) ?? null) : null,
        following: state.followedIds.includes(row.actor.id),
        time: shortTimeAgo(row.createdAt, now),
      })),
    })),
  };
}

export function useNotifications() {
  return useQuery({ queryKey: notificationKeys.all, queryFn: loadNotifications });
}

/** Ponto verde no sino do feed e no Início da navbar. */
export function useHasUnreadNotifications() {
  return useNotifications().data?.unread ?? false;
}

export function useMarkNotificationsRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => repository.markNotificationsRead(),
    onSettled: () => client.invalidateQueries({ queryKey: notificationKeys.all }),
  });
}
