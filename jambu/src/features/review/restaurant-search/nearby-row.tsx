import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";

/** "Ver lugares perto de mim": a permissão de localização só é pedida neste toque (E4, opção C). */
export function NearbyRow({ onPress }: { onPress: () => void }) {
  const { colors } = useJambuTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Ver lugares perto de mim"
      accessibilityHint="Pede a sua localização para mostrar os restaurantes onde você está"
      style={styles.row}
    >
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        <Icon name="location" size={20} color={colors.action} />
      </View>
      <AppText variant="reviewItem" style={styles.text} numberOfLines={1}>
        Ver lugares perto de mim
      </AppText>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

/** Enquanto o GPS e a busca dos lugares perto respondem. */
export function NearbyLoadingRow() {
  const { colors } = useJambuTheme();
  return (
    <View style={styles.loading} accessible accessibilityRole="progressbar" accessibilityLabel="Procurando lugares perto de você">
      <ActivityIndicator color={colors.muted} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: space[12] },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  text: { flex: 1 },
  loading: { minHeight: 64, justifyContent: "center", alignItems: "flex-start" },
});
