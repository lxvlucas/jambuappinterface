import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";

type Props = { nome: string; endereco: string | null; loading: boolean; erro: boolean; onPress: () => void };

/**
 * Lugar do Google Maps ainda não cadastrado (nome e endereço só exibidos). Tocar abre o lugar ou o cadastro; a falha
 * aparece logo abaixo da linha tocada.
 */
export function GoogleRow({ nome, endereco, loading, erro, onPress }: Props) {
  const { colors } = useJambuTheme();
  return (
    <View>
      <PressableScale
        onPress={onPress}
        disabled={loading}
        accessibilityRole="button"
        accessibilityLabel={endereco ? `${nome}, ${endereco}, do Google Maps` : `${nome}, do Google Maps`}
        accessibilityHint="Escolhe este lugar do Google Maps"
        accessibilityState={{ busy: loading }}
        style={styles.row}
      >
        <Icon name="map-pin" size={20} color={colors.muted} />
        <View style={styles.text}>
          <AppText variant="reviewItem" numberOfLines={1}>
            {nome}
          </AppText>
          {endereco ? (
            <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
              {endereco}
            </AppText>
          ) : null}
        </View>
        {loading ? <ActivityIndicator size="small" color={colors.muted} /> : <Icon name="chevron-right" size={20} color={colors.muted} />}
      </PressableScale>
      {erro ? (
        <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite" style={styles.erro}>
          Não foi possível abrir esse lugar. Tente de novo.
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: space[20] },
  erro: { paddingBottom: space[8] },
  text: { flex: 1, gap: 2 },
});
