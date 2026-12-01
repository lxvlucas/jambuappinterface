import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

/**
 * Pulso de carregamento (Figma "Jambu / Skeleton / Publicação"): opacidade 1 → 0,6 em 1,2 s,
 * ease-in-out, infinito. Com Reduzir movimento fica parado. Pulsa o bloco inteiro de uma vez,
 * não cada barra: um único loop é mais barato e lê como uma coisa só.
 */
export function SkeletonPulse({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando"
      style={[reduced ? null : pulse, style]}
    >
      {children}
    </Animated.View>
  );
}

const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.6 } },
  animationDuration: 1200,
  animationTimingFunction: "ease-in-out",
  animationIterationCount: "infinite",
  animationDirection: "alternate",
} as const;
