import { router, usePathname } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useHasUnreadNotifications } from "@/data/notification-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget, radius, space } from "@/design/tokens";
import { AppText } from "./app-text";
import { Icon, type IconName } from "./icon";
import { pushOnce } from "./navigate";
import { emitTabReselect } from "./tab-reselect";

type TabName = "index" | "explore" | "eatlist" | "profile";
type Item = { name: TabName; label: string; icon: IconName; path: "/" | "/explore" | "/eatlist" | "/profile" };

// Mesmas abas da navbar do celular, na mesma ordem; o Avaliar vem por último, em destaque.
const items: Item[] = [
  { name: "index", label: "Início", icon: "home", path: "/" },
  { name: "explore", label: "Explorar", icon: "search", path: "/explore" },
  { name: "eatlist", label: "Eatlist", icon: "cloche", path: "/eatlist" },
  { name: "profile", label: "Perfil", icon: "user", path: "/profile" },
];

const iconSize = 26;
const maxWidth = 220;

/** Navegação vertical do site no PC (coluna da esquerda). No celular, quem navega é a NavBar. */
export function SideNav() {
  const { colors } = useJambuTheme();
  const pathname = usePathname();
  const unread = useHasUnreadNotifications();
  return (
    <View accessibilityRole="tablist" style={styles.nav}>
      <AppText variant="postRestaurant" accessibilityRole="header" style={styles.brand}>
        jambu
      </AppText>
      {items.map((item) => {
        const active = item.path === pathname;
        const badge = item.name === "index" && unread;
        return (
          <Pressable
            key={item.name}
            accessibilityRole="tab"
            accessibilityLabel={badge ? `${item.label}, há notificações novas` : item.label}
            accessibilityState={{ selected: active }}
            onPress={() => (active ? emitTabReselect(item.name) : router.navigate(item.path))}
            style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surface }]}
          >
            <View style={styles.iconBox}>
              <Icon name={item.icon} size={iconSize} color={active ? colors.ink : colors.muted} />
              {badge ? <View style={[styles.badge, { backgroundColor: colors.notification }]} /> : null}
            </View>
            <AppText variant="postSection" tone={active ? "ink" : "muted"} style={!active && styles.inactive}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Avaliar uma refeição"
        onPress={() => pushOnce("/review")}
        style={({ pressed }) => [styles.review, { backgroundColor: colors.action }, pressed && styles.reviewPressed]}
      >
        <Icon name="plus" size={22} color={colors.onAction} />
        <AppText variant="button" tone="onAction">
          Avaliar
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { width: "100%", maxWidth, paddingTop: space[24], paddingHorizontal: space[12], gap: space[4] },
  brand: { paddingHorizontal: space[12], marginBottom: space[16] },
  item: {
    minHeight: minTarget + space[4],
    flexDirection: "row",
    alignItems: "center",
    gap: space[16],
    paddingHorizontal: space[12],
    borderRadius: radius.full,
  },
  iconBox: { width: iconSize, height: iconSize, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", right: -3, top: -1, width: 9, height: 9, borderRadius: 4.5 },
  inactive: { fontWeight: "400" },
  review: {
    marginTop: space[16],
    minHeight: minTarget + space[4],
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: space[8],
    borderRadius: radius.full,
  },
  reviewPressed: { opacity: 0.88 },
});
