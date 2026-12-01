import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { Icon } from "./icon";

type Props = { onPress: () => void; accessibilityLabel?: string };

/**
 * "Jambu / Botão fechar" (Figma): círculo de 32 em vidro/selecao com o X de 16. O toque tem 44
 * (alvo/ios) — o hitSlop completa a área sem aumentar o desenho.
 */
export function CloseButton({ onPress, accessibilityLabel = "Fechar" }: Props) {
  const { colors } = useJambuTheme();
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
      <View style={[styles.circle, { backgroundColor: colors.glass.selection }]}>
        <Icon name="close-small" size={16} color={colors.ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
