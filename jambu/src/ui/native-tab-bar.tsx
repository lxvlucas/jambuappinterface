import { usePathname } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { useHasUnreadNotifications } from "@/data/notification-queries";
import { useJambuTheme } from "@/design/theme";
import { pushOnce } from "./navigate";
import { emitTabReselect } from "./tab-reselect";
import { ToastHost } from "./toast";

type TabName = "index" | "explore" | "eatlist" | "profile";
// O iOS não deixa colorir o ícone SF de uma aba só: o "+" verde é um PNG desenhado na cor/acao
// (anel 28 pt, como o botão da navbar própria), com renderingMode "original" para manter a cor.
const reviewIcon = require("@/assets/images/tabIcons/review.png");
const paths: Record<TabName, string> = { index: "/", explore: "/explore", eatlist: "/eatlist", profile: "/profile" };

/**
 * iOS: a barra de abas do sistema (no iOS 26, Liquid Glass com o efeito "gelatinoso").
 * Avaliar não é aba: fica `disabled` (o sistema não seleciona, mas avisa o tabPress) e abre o modal.
 * Tocar de novo na aba ativa avisa a tela (o feed rola ao topo), como na navbar própria.
 */
export function NativeTabBar() {
  const { colors } = useJambuTheme();
  const pathname = usePathname();
  const unread = useHasUnreadNotifications();

  const reselect = (tab: TabName) => ({
    tabPress: () => {
      if (pathname === paths[tab]) emitTabReselect(tab);
    },
  });

  return (
    // O tamanho do badge é do sistema (não dá para diminuir); a cor segue a bolinha da navbar própria.
    <NativeTabs tintColor={colors.ink} iconColor={colors.muted} badgeBackgroundColor={colors.notification}>
      <NativeTabs.Trigger name="index" listeners={reselect("index")}>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} />
        <NativeTabs.Trigger.Label>Início</NativeTabs.Trigger.Label>
        {unread ? <NativeTabs.Trigger.Badge /> : null}
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore" listeners={reselect("explore")}>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" />
        <NativeTabs.Trigger.Label>Explorar</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="avaliar" disabled listeners={{ tabPress: () => pushOnce("/review") }}>
        <NativeTabs.Trigger.Icon src={reviewIcon} renderingMode="original" />
        <NativeTabs.Trigger.Label>Avaliar</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="eatlist" listeners={reselect("eatlist")}>
        <NativeTabs.Trigger.Icon sf="fork.knife" />
        <NativeTabs.Trigger.Label>Eatlist</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile" listeners={reselect("profile")}>
        <NativeTabs.Trigger.Icon sf={{ default: "person", selected: "person.fill" }} />
        <NativeTabs.Trigger.Label>Perfil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <ToastHost />
    </NativeTabs>
  );
}
