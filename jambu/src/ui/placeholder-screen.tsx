import { router, type Href } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useJambuTheme } from "@/design/theme";
import { pushOnce } from "./navigate";

// Tela temporária da fase 0: mostra qual frame do Figma vai ocupar a rota
// e oferece atalhos para testar a navegação. Cada rota troca isto pela tela real.
type Props = {
  title: string;
  figmaFrame: string;
  links?: { label: string; href: Href }[];
  canGoBack?: boolean;
};

export function PlaceholderScreen({ title, figmaFrame, links = [], canGoBack = false }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 16, backgroundColor: colors.background }]}>
      {canGoBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={() => router.back()}
          style={styles.link}
        >
          <Text style={[styles.body, { color: colors.ink }]}>‹ Voltar</Text>
        </Pressable>
      ) : null}
      <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
        {title}
      </Text>
      <Text style={[styles.body, { color: colors.muted }]}>Figma: {figmaFrame}</Text>
      {links.map((link) => (
        <Pressable
          key={link.label}
          accessibilityRole="link"
          onPress={() => pushOnce(link.href)}
          style={styles.link}
        >
          <Text style={[styles.body, { color: colors.action }]}>{link.label} ›</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, gap: 8 },
  title: { fontFamily: "Figtree", fontSize: 28, fontWeight: "600" },
  body: { fontFamily: "Figtree", fontSize: 15 },
  link: { minHeight: 48, justifyContent: "center" },
});
