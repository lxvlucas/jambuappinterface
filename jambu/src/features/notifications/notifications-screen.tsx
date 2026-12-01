import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { pictures } from "@/data/fixtures/pictures";
import { useToggleFollow } from "@/data/meal-queries";
import { useMarkNotificationsRead, useNotifications, type NotificationItem } from "@/data/notification-queries";
import { useJambuTheme } from "@/design/theme";
import { mealCover } from "@/domain/meals";
import { notificationText } from "@/domain/notifications";
import { StateMessage } from "@/features/feed/feed-states";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { usePullRefresh } from "@/ui/pull-refresh";

const margin = 16;
type Entry = { type: "header"; key: string; title: string } | { type: "row"; key: string; item: NotificationItem };

/** Curtida, comentário e resposta abrem o post; novo seguidor abre o perfil. */
function open(item: NotificationItem) {
  if (item.kind === "follow") pushOnce({ pathname: "/user/[id]", params: { id: item.actor.id } });
  else if (item.meal) pushOnce({ pathname: "/meal/[id]", params: { id: item.meal.id, from: "Notificações" } });
}

/** Figma "Notificação": avatar 44 com ponto de não lida, texto com o nome em negrito e o tempo, e a ação à direita. */
function NotificationRowView({ item }: { item: NotificationItem }) {
  const { colors } = useJambuTheme();
  const follow = useToggleFollow();
  const text = notificationText(item, item.meal?.restaurant.name ?? null);
  const cover = item.meal ? mealCover(item.meal) : null;
  return (
    <Pressable
      onPress={() => open(item)}
      accessibilityRole="button"
      accessibilityLabel={`${item.read ? "" : "Nova. "}${text.who}${text.what} ${item.time}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View>
        <Avatar uri={item.actor.avatarUrl || null} size={44} />
        {item.read ? null : <View style={[styles.dot, { backgroundColor: colors.notification, borderColor: colors.background }]} />}
      </View>
      <AppText variant="feedBody" numberOfLines={3} style={styles.text}>
        <AppText variant="feedBody" style={styles.bold}>
          {text.who}
        </AppText>
        {text.what}
        <AppText variant="feedBody" tone="muted">
          {` ${item.time}`}
        </AppText>
      </AppText>
      {item.kind === "follow" ? (
        <Button
          label={item.following ? "Seguindo" : "Seguir de volta"}
          variant={item.following ? "outline" : "primary"}
          size="small"
          onPress={() => follow.mutate(item.actor.id)}
        />
      ) : cover ? (
        <Image
          source={pictures[cover.imageUrl] ?? { uri: cover.imageUrl }}
          contentFit="cover"
          style={[styles.thumb, { backgroundColor: colors.surface }]}
          accessible={false}
        />
      ) : null}
    </Pressable>
  );
}

/** Notificações (Figma "Notificações · iOS · lista" e "· vazia"). Abre pelo sino do feed. */
export function NotificationsScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const query = useNotifications();
  const markRead = useMarkNotificationsRead();
  const refresh = usePullRefresh(query.refetch);
  const page = query.data;
  const entries: Entry[] = (page?.sections ?? []).flatMap((section) => [
    { type: "header" as const, key: `h-${section.title}`, title: section.title },
    ...section.items.map((item) => ({ type: "row" as const, key: item.id, item })),
  ]);

  let body;
  if (query.isPending) body = <ActivityIndicator color={colors.muted} style={styles.loading} />;
  else if (query.isError)
    body = <StateMessage icon="no-network" title="Não foi possível carregar" description="Confira a conexão e tente de novo." />;
  else
    body = (
      <FlashList
        data={entries}
        keyExtractor={(entry) => entry.key}
        getItemType={(entry) => entry.type}
        refreshControl={refresh}
        contentContainerStyle={{ paddingHorizontal: margin, paddingBottom: insets.bottom + 24 }}
        ListEmptyComponent={
          <StateMessage icon="bell" title="Nada por aqui ainda" description="Curtidas, comentários e novos seguidores aparecem aqui." />
        }
        renderItem={({ item: entry }) =>
          entry.type === "header" ? (
            <AppText variant="profileName" accessibilityRole="header" style={styles.section}>
              {entry.title}
            </AppText>
          ) : (
            <NotificationRowView item={entry.item} />
          )
        }
      />
    );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Enter index={0} style={[styles.top, { paddingTop: insets.top + 4 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
          <Icon name="back" size={24} color={colors.ink} />
        </Pressable>
        <AppText variant="reviewHeader" accessibilityRole="header" style={styles.title}>
          Notificações
        </AppText>
        {page?.unread ? (
          <Pressable onPress={() => markRead.mutate()} accessibilityRole="button" hitSlop={8} style={styles.markRead}>
            <AppText variant="reviewChoice" tone="action">
              Marcar como lidas
            </AppText>
          </Pressable>
        ) : null}
      </Enter>
      <View style={styles.root}>{body}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", paddingLeft: 8, paddingRight: margin, paddingBottom: 4 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
  markRead: { minHeight: 44, justifyContent: "center" },
  section: { paddingTop: 12, paddingBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  pressed: { opacity: 0.7 },
  dot: { position: "absolute", top: 0, right: 0, width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  text: { flex: 1 },
  bold: { fontWeight: "600" },
  thumb: { width: 40, height: 53, borderRadius: 8 },
  loading: { marginTop: 80 },
});
