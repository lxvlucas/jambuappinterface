import { StyleSheet } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { useJambuTheme } from "@/design/theme";

/**
 * "Luz residual · origem fora da tela" (Figma): brilho verde que nasce abaixo da tela.
 * Gradiente radial elíptico no quadro 393 × 852 — centro em (196,5; 954), raios 354 × 511 —,
 * esticado para o tamanho real da tela. Decorativo: não recebe toque nem leitor de tela.
 */
export function ReviewGlow() {
  const { colors } = useJambuTheme();
  return (
    <Svg
      pointerEvents="none"
      accessible={false}
      style={StyleSheet.absoluteFill}
      viewBox="0 0 393 852"
      preserveAspectRatio="none"
    >
      <Defs>
        {/* Elipse por gradientTransform (círculo de raio 353,7 esticado 1,445× na vertical):
            o Android ignora rx/ry do RadialGradient e o brilho sumia. */}
        <RadialGradient
          id="review-glow"
          gradientUnits="userSpaceOnUse"
          cx={196.5}
          cy={954.24}
          r={353.7}
          gradientTransform={`translate(196.5 954.24) scale(1 ${511.2 / 353.7}) translate(-196.5 -954.24)`}
        >
          <Stop offset="0" stopColor={colors.action} stopOpacity={0.2} />
          <Stop offset="0.4" stopColor={colors.action} stopOpacity={0.075} />
          <Stop offset="1" stopColor={colors.action} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={393} height={852} fill="url(#review-glow)" />
    </Svg>
  );
}
