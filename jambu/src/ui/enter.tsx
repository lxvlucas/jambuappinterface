import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion, staggerDelay } from "@/design/motion";

// Entrada de tela (motion.md / Figma "Animações"): opacidade + 8 px, 320 ms, ease.out, em
// cascata de 35 ms por bloco. Animação CSS do Reanimated, roda uma vez ao montar.
// fillMode "backwards": o bloco fica invisível durante o atraso, sem piscar antes de entrar.
const slideIn = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: motion.enterDistance }] },
    to: { opacity: 1, transform: [{ translateY: 0 }] },
  },
  animationDuration: motion.enter,
  animationTimingFunction: cssEaseOut,
  animationFillMode: "backwards",
} satisfies CSSStyle<ViewStyle>;

// Movimento reduzido: só a opacidade, sem deslocamento.
const fadeIn = {
  ...slideIn,
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
} satisfies CSSStyle<ViewStyle>;

type Props = { index: number; style?: StyleProp<ViewStyle>; children: ReactNode };

/** Bloco que entra na cascata da tela; `index` é a ordem (0 primeiro). */
export function Enter({ index, style, children }: Props) {
  const reduced = useReducedMotion();
  return (
    <Animated.View style={[style, reduced ? fadeIn : slideIn, { animationDelay: staggerDelay(index) }]}>
      {children}
    </Animated.View>
  );
}
