import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { minTarget } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";

type Props = { checked: boolean; locating: boolean; onToggle: () => void };

/**
 * Figma 08 · B/B2: "Estou no restaurante agora". Marcada (padrão) usa o GPS e fica em cor/acao;
 * desmarcada, a tela mostra o mapa para marcar o lugar.
 */
export function HereNowCheckbox({ checked, locating, onToggle }: Props) {
  const { colors } = useJambuTheme();
  const tone = checked ? "action" : "ink";
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, busy: locating }}
      accessibilityLabel="Estou no restaurante agora"
      accessibilityHint={checked ? "Desmarque para marcar o lugar no mapa" : "Usa a localização do celular"}
      style={styles.row}
    >
      <Icon name="location" size={20} color={checked ? colors.action : colors.ink} />
      <View style={styles.text}>
        <AppText variant="reviewOrigin" tone={tone}>
          Estou no restaurante agora
        </AppText>
        <AppText variant="reviewOriginMeta" tone={checked ? "action" : "muted"}>
          {checked ? "Vamos usar a localização do celular" : "Marque o lugar no mapa abaixo"}
        </AppText>
      </View>
      {locating ? (
        <ActivityIndicator size="small" color={colors.action} />
      ) : checked ? (
        <View style={[styles.box, { backgroundColor: colors.action }]}>
          <Icon name="check" size={14} color={colors.onAction} />
        </View>
      ) : (
        <View style={[styles.box, { borderWidth: 1.5, borderColor: colors.ink }]} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: Math.max(minTarget, 56), flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12 },
  text: { flex: 1, gap: 2 },
  box: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
