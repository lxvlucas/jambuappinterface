import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { minTarget, radius, space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";

type Props = { termo: string; destaque: boolean; onPress: () => void };

/**
 * Figma 08 · A: não achou → cria o restaurante e segue com a avaliação. Em destaque quando a busca não achou nada;
 * com resultados, vira um link discreto no fim (o lugar da pessoa pode não ser nenhum dos achados).
 */
export function AddRestaurantRow({ termo, destaque, onPress }: Props) {
  const { colors } = useJambuTheme();
  const rotulo = `Adicionar “${termo}”`;
  if (!destaque) {
    return (
      <PressableScale
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Não achou? ${rotulo}`}
        accessibilityHint="Cria o restaurante e segue com a avaliação"
        style={styles.link}
      >
        <AppText variant="reviewAction" tone="action" numberOfLines={1}>
          {`Não achou? ${rotulo}`}
        </AppText>
      </PressableScale>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityHint="Cria o restaurante e segue com a avaliação"
      style={[styles.card, { backgroundColor: colors.surface }]}
    >
      <View style={[styles.icon, { backgroundColor: colors.action }]}>
        <Icon name="plus" size={20} color={colors.onAction} />
      </View>
      <View style={styles.text}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {rotulo}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={2}>
          Crie o restaurante e siga com a avaliação.
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: minTarget, justifyContent: "center", marginTop: space[4] },
  card: {
    minHeight: 72,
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
