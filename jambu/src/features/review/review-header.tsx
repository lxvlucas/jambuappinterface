import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useJambuTheme } from "@/design/theme";
import type { type as typography } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";

// Cabeçalho dos passos da avaliação (Figma): fechar de 48 em vidro Frost a 6 da status bar,
// título a 16 do botão, ação opcional à direita (ex.: "Avançar"). Margens de 20.
const closeSize = 48;

type Props = {
  title: string;
  titleVariant?: keyof typeof typography;
  closeLabel: string;
  onClose: () => void;
  action?: ReactNode;
};

export function ReviewHeader({ title, titleVariant = "reviewHeader", closeLabel, onClose, action }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 6 }]}>
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={closeLabel} hitSlop={4}>
        <GlassSurface variant="frost" style={styles.close}>
          <Icon name="close-small" size={20} color={colors.ink} />
        </GlassSurface>
      </Pressable>
      <AppText variant={titleVariant} accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </AppText>
      {action}
    </View>
  );
}

/** "Avançar" do cabeçalho: vidro com texto quando pode; superfície elevada e texto apagado quando aguarda. */
export function HeaderAction({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const { colors } = useJambuTheme();
  const content = (
    <AppText variant="reviewAction" tone={disabled ? "muted" : "ink"}>
      {label}
    </AppText>
  );
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      hitSlop={4}
    >
      {disabled ? (
        <View style={[styles.action, { backgroundColor: colors.raised }]}>{content}</View>
      ) : (
        <GlassSurface variant="frost" style={styles.action}>
          {content}
        </GlassSurface>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20 },
  close: { width: closeSize, height: closeSize, borderRadius: closeSize / 2, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
  action: { width: 94, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
