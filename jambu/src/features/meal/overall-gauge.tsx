import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { easeOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import { formatMealRating } from "@/domain/jambu";
import { ratingBand } from "@/domain/rating-band";
import { AppText } from "@/ui/app-text";
import { overallArc } from "./overall-arc";

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Figma "Meal / Overall": caixa 44 × 40, arco num quadro de 52 deslocado −4; 270° aberto embaixo.
const box = 52;
const center = box / 2;
const radius = 19.5;
const stroke = 3;
const startAngle = 135; // graus, sentido horário a partir do eixo x (0° = direita, 90° = baixo)
const sweep = 270;
const arcLength = 2 * Math.PI * radius * (sweep / 360);

const point = (angle: number) => {
  const rad = (angle * Math.PI) / 180;
  return `${center + radius * Math.cos(rad)} ${center + radius * Math.sin(rad)}`;
};
const arcPath = `M ${point(startAngle)} A ${radius} ${radius} 0 1 1 ${point(startAngle + sweep)}`;

/**
 * Medidor da média da meal: arco = nota/5, cor e número na faixa da nota. Vazio sem pratos.
 * `scale`: versões menores do Figma (0,66 no Meal / Tile da grade). `animated` false: já cheio —
 * na grade são dezenas de medidores entrando juntos, o desenho do arco viraria ruído.
 */
export function OverallGauge({ rating, scale = 1, animated = true }: { rating: number | null; scale?: number; animated?: boolean }) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion() || !animated;
  const fill = overallArc(rating);
  const band = rating === null ? null : ratingBand(rating);
  // Desenha uma vez, ao montar (motion.md): 600 ms após 150 ms; o número aparece em 250 ms.
  // Movimento reduzido: já cheio.
  const progress = useSharedValue(reduced ? fill : 0);
  const numberOpacity = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) {
      progress.set(fill);
      numberOpacity.set(1);
      return;
    }
    progress.set(withDelay(150, withTiming(fill, { duration: 600, easing: easeOut })));
    numberOpacity.set(withDelay(150, withTiming(1, { duration: 250, easing: easeOut })));
  }, [fill, reduced, progress, numberOpacity]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: arcLength * (1 - progress.get()),
  }));
  const numberStyle = useAnimatedStyle(() => ({ opacity: numberOpacity.get() }));

  return (
    <View style={{ width: 44 * scale, height: 40 * scale }}>
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={rating === null ? "Ainda sem nota" : `Média ${formatMealRating(rating)} de 5`}
      style={[styles.box, scale !== 1 && { transform: [{ scale }], transformOrigin: "0 0" }]}
    >
      <Svg width={box} height={box} style={styles.svg}>
        <Path d={arcPath} stroke={colors.emptyStar} strokeWidth={stroke} strokeLinecap="round" fill="none" />
        {band === null ? null : (
          <AnimatedPath
            d={arcPath}
            stroke={colors.rating[band]}
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            strokeDasharray={`${arcLength} ${arcLength}`}
            animatedProps={arcProps}
          />
        )}
      </Svg>
      {rating === null || band === null ? null : (
        <Animated.View style={[styles.number, numberStyle]}>
          <AppText variant="feedRating" style={[styles.value, { color: colors.ratingText[band] }]}>
            {formatMealRating(rating)}
          </AppText>
        </Animated.View>
      )}
    </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 44, height: 40 },
  svg: { position: "absolute", left: -4, top: -4 },
  number: { position: "absolute", left: 0, right: 0, top: 12 },
  value: { fontSize: 15, lineHeight: 20, fontWeight: "700", textAlign: "center" },
});
