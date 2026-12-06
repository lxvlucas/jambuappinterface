import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { ProfileRail } from "./profile-rail";
import { useShellLayout } from "./shell-layout";
import { SideNav } from "./side-nav";

type Props = { signedIn: boolean; children: ReactNode };

/**
 * Site no PC: navegação | telas (coluna central) | perfil. Envolve a pilha inteira, então o
 * post, o restaurante e as configurações também abrem na coluna central. Sem sessão (login),
 * só a coluna central. No celular e no app nativo, devolve as telas como estão.
 */
export function DesktopShell({ signedIn, children }: Props) {
  const { colors } = useJambuTheme();
  const { desktop, contentWidth } = useShellLayout();
  if (!desktop) return children;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.side, styles.left]}>{signedIn ? <SideNav /> : null}</View>
      <View style={[styles.center, { width: contentWidth, borderColor: colors.line }]}>{children}</View>
      <View style={[styles.side, styles.right]}>{signedIn ? <ProfileRail /> : null}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: "row" },
  side: { flex: 1 },
  left: { alignItems: "flex-end" },
  right: { alignItems: "flex-start" },
  // overflow: as telas (e os sheets e modais delas) ficam presas na coluna.
  center: { overflow: "hidden", borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth },
});
