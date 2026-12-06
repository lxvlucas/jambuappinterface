import { TabList, TabSlot, TabTrigger, Tabs } from "expo-router/ui";
import { Platform, StyleSheet } from "react-native";
import { NativeTabBar } from "@/ui/native-tab-bar";
import { NavBar } from "@/ui/nav-bar";
import { ToastHost } from "@/ui/toast";
import type { ErrorBoundaryProps } from "expo-router";
import { RouteError } from "@/features/route-error/route-error";
import { useShellLayout } from "@/ui/shell-layout";

// A navbar real fica fora do TabList (padrão "TabList escondido" da doc do expo-router/ui):
// assim ela pode ter o botão Avaliar, que abre um modal e não é uma aba.
// iOS: barra de abas nativa (NativeTabs, Liquid Glass no iOS 26). Android e web: navbar própria.
/** Erro em qualquer tela sem boundary próprio: tela de erro com "Tentar de novo" (Expo Router). */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <RouteError retry={retry} />;
}

export default function TabsLayout() {
  // No PC (web larga), a navegação é a SideNav da coluna da esquerda (DesktopShell).
  const { desktop } = useShellLayout();
  if (Platform.OS === "ios") return <NativeTabBar />;
  return (
    <Tabs style={styles.root}>
      <TabSlot />
      {desktop ? null : <NavBar />}
      <ToastHost />
      <TabList style={styles.hidden}>
        <TabTrigger name="index" href="/" />
        <TabTrigger name="explore" href="/explore" />
        <TabTrigger name="eatlist" href="/eatlist" />
        <TabTrigger name="profile" href="/profile" />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hidden: { display: "none" },
});
