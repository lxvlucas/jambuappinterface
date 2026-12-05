import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";

const notaFormatada = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

type Props = { nome: string; endereco: string | null; nota: number | null; avaliacoes: number; onPress: () => void };

/** Restaurante do Jambu: nome em cima; "★ 4,5 (3) · rua e bairro" embaixo. Um toque abre a escolha das fotos. */
export function RestaurantRow({ nome, endereco, nota, avaliacoes, onPress }: Props) {
  const { colors } = useJambuTheme();
  const notaTexto = nota === null ? null : `★ ${notaFormatada.format(nota)} (${avaliacoes})`;
  const meta = [notaTexto, endereco].filter(Boolean).join(" · ");
  const falada = [
    nome,
    nota === null ? null : `nota ${notaFormatada.format(nota)}, ${avaliacoes} ${avaliacoes === 1 ? "avaliação" : "avaliações"}`,
    endereco,
  ].filter(Boolean).join(", ");
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={falada}
      accessibilityHint="Abre a escolha das fotos"
      style={styles.row}
    >
      <View style={styles.text}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {nome}
        </AppText>
        {meta ? (
          <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
            {meta}
          </AppText>
        ) : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: space[20] },
  text: { flex: 1, gap: 2 },
});
