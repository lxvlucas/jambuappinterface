import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { minTarget, space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";

type Props = { checked: boolean; locating: boolean; onSelect: () => void };

/**
 * Figma 08 · B2/B3: primeira opção de "Onde fica", "Estou no restaurante agora". Marcada (padrão) usa o GPS e fica
 * em cor/acao; a outra opção é o ponto marcado no mapa (OtherAddressOption).
 */
export function HereNowCheckbox({ checked, locating, onSelect }: Props) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ checked, busy: locating }}
      accessibilityLabel="Estou no restaurante agora"
      accessibilityHint="Usa a sua localização atual"
      style={styles.row}
    >
      <Icon name="location" size={20} color={checked ? colors.action : colors.muted} />
      <View style={styles.text}>
        <AppText variant="reviewOrigin" tone={checked ? "action" : "ink"}>
          Estou no restaurante agora
        </AppText>
        <AppText variant="reviewOriginMeta" tone={checked ? "action" : "muted"}>
          Usa a sua localização atual
        </AppText>
      </View>
      {locating ? (
        <ActivityIndicator size="small" color={colors.action} />
      ) : checked ? (
        <View style={[styles.radio, { backgroundColor: colors.action }]}>
          <Icon name="check" size={16} color={colors.onAction} />
        </View>
      ) : (
        <View style={[styles.radio, { borderWidth: 1.5, borderColor: colors.ink }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: Math.max(minTarget, 56), flexDirection: "row", alignItems: "center", gap: space[12], paddingHorizontal: space[16] },
  text: { flex: 1, gap: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
