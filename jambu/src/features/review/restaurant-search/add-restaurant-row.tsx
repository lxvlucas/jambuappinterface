import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { minTarget, radius, space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";

type Props = { termo: string; destaque: boolean; onPress: () => void };

/**
 * Figma 08 · A: não achou → cria o restaurante e segue com a avaliação. Sempre o cartão: em destaque (círculo verde)
 * quando a busca não achou nada; com resultados, a versão sóbria (círculo neutro), no fim da lista.
 */
export function AddRestaurantRow({ termo, destaque, onPress }: Props) {
  const { colors } = useJambuTheme();
  const rotulo = `Adicionar “${termo}”`;
  const apoio = destaque ? "Crie o restaurante e siga com a avaliação." : "Não achou? Crie o restaurante e siga com a avaliação.";
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${rotulo}. ${apoio}`}
      accessibilityHint="Cria o restaurante e segue com a avaliação"
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      <View style={[styles.icon, { backgroundColor: destaque ? colors.action : colors.raised }]}>
        <Icon name="plus" size={20} color={destaque ? colors.onAction : colors.ink} />
      </View>
      <View style={styles.text}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {rotulo}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={2}>
          {apoio}
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: Math.max(72, minTarget),
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    paddingHorizontal: space[16],
    paddingVertical: space[12],
    borderRadius: radius[16],
    marginTop: space[8],
  },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
