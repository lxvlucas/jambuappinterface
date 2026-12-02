import { useMutation, useQuery } from "@tanstack/react-query";
import type { Meal } from "@/domain/jambu";
import type { NotificationRow } from "@/domain/notifications";

export const notificationKeys = { all: ["notifications"] as const };

/** Linha pronta para a tela: o post (miniatura e restaurante) e se já sigo quem me seguiu. */
export type NotificationItem = NotificationRow & { meal: Meal | null; following: boolean; time: string };
export type NotificationsPage = {
  sections: { title: string; items: NotificationItem[] }[];
  unread: boolean;
};

/**
 * A API ainda não tem notificações (decisão A de 02/12): estado vazio honesto, sem notificação de exemplo no APK.
 * Quando a rota existir, só esta função muda (a tela e o agrupamento em domain/notifications.ts continuam).
 */
export async function carregarNotificacoes(): Promise<NotificationsPage> {
  return { sections: [], unread: false };
}

export function useNotifications() {
  return useQuery({ queryKey: notificationKeys.all, queryFn: carregarNotificacoes });
}

/** Ponto verde no sino do feed e no Início da navbar. */
export function useHasUnreadNotifications() {
  return useNotifications().data?.unread ?? false;
}

/** Sem notificações na API ainda: marcar como lidas não tem o que mandar. */
export function useMarkNotificationsRead() {
  return useMutation({ mutationFn: async () => {} });
}
