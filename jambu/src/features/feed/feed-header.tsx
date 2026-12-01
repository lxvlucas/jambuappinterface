import { Pressable, StyleSheet, View } from "react-native";
import { useHasUnreadNotifications } from "@/data/notification-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget } from "@/design/tokens";
import type { FeedTab } from "@/domain/feed";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { TabBar } from "@/ui/tab-bar";

const tabs: { value: FeedTab; label: string }[] = [
  { value: "forYou", label: "Para você" },
  { value: "following", label: "Seguindo" },
];

/** Abas Para você · Seguindo. O conteúdo troca sem animação; só o indicador desliza (motion.md). */
export function FeedTabs({ value, onChange }: { value: FeedTab; onChange: (tab: FeedTab) => void }) {
  return <TabBar tabs={tabs} value={value} onChange={onChange} />;
}

/** Altura do bloco título + sino, com o respiro de 2 em cima e 8 até a lista (Figma). */
export const feedTopHeight = 2 + minTarget + 8;

/** "O que estão provando" + sino de notificações (badge verde, sem número). */
export function FeedTop() {
  const { colors } = useJambuTheme();
  const unread = useHasUnreadNotifications();
  return (
    <View style={styles.top}>
      <AppText variant="feedRestaurant" accessibilityRole="header" style={styles.title}>
        O que estão provando
      </AppText>
      <Pressable
        onPress={() => pushOnce("/notifications")}
        accessibilityRole="button"
        accessibilityLabel={unread ? "Notificações, há novas" : "Notificações"}
        style={styles.bell}
      >
        <Icon name="bell" size={24} color={colors.ink} />
        {unread ? <View style={[styles.badge, { backgroundColor: colors.notification }]} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    marginTop: 2,
    marginHorizontal: 16,
    height: minTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  title: { flex: 1 },
  bell: { width: minTarget, height: minTarget, alignItems: "center", justifyContent: "center" },
  badge: {
    position: "absolute",
    left: minTarget / 2 + 4,
    top: minTarget / 2 - 13,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
