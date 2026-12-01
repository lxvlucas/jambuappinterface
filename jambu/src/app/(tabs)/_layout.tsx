import { TabList, TabSlot, TabTrigger, Tabs } from "expo-router/ui";
import { Platform, StyleSheet } from "react-native";
import { NativeTabBar } from "@/ui/native-tab-bar";
import { NavBar } from "@/ui/nav-bar";
import { ToastHost } from "@/ui/toast";

// A navbar real fica fora do TabList (padrão "TabList escondido" da doc do expo-router/ui):
// assim ela pode ter o botão Avaliar, que abre um modal e não é uma aba.
// iOS: barra de abas nativa (NativeTabs, Liquid Glass no iOS 26). Android e web: navbar própria.
export default function TabsLayout() {
  if (Platform.OS === "ios") return <NativeTabBar />;
  return (
    <Tabs style={styles.root}>
      <TabSlot />
      <NavBar />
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
