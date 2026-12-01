import { StyleSheet, View } from "react-native";
import { formatRating, starFractions } from "@/domain/jambu";
import { ratingBand } from "@/domain/rating-band";
import { useJambuTheme } from "@/design/theme";
import { Icon } from "./icon";

type Props = {
  rating: number;
  /** 12 (overall ao lado do restaurante) ou 13 (prato sobre a foto), como no Figma. */
  size: number;
  gap?: number;
};

/**
 * Cinco estrelas na cor da faixa da nota. Como no Figma: a estrela vazia (cor/estrela-vazia)
 * e, por cima, a colorida recortada na fração da nota (3,75 preenche 75% da quarta).
 */
export function Stars({ rating, size, gap = 0 }: Props) {
  const { colors } = useJambuTheme();
  const fill = colors.rating[ratingBand(rating)];
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Nota ${formatRating(rating)} de 5`}
      style={styles.row}
    >
      {/* Espaço por margem, não `gap`: o RN ignora gap negativo (e a fileira ficava mais larga
          do que o toque das estrelas supunha). */}
      {starFractions(rating).map((fraction, index) => (
        <View key={index} style={{ width: size, height: size, marginLeft: index === 0 ? 0 : gap }}>
          <Icon name="star" size={size} color={colors.emptyStar} />
          {fraction > 0 ? (
            <View style={[styles.fill, { width: size * fraction }]}>
              <Icon name="star" size={size} color={fill} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
  fill: { position: "absolute", left: 0, top: 0, bottom: 0, overflow: "hidden" },
});
