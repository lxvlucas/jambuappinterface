import { useState, type ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";

type Props = Omit<PressableProps, "children" | "style"> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Feedback de toque do Jambu (motion.md): escala 0,97 em 120 ms ao pressionar, volta em 160 ms.
 * Com movimento reduzido, troca a escala por opacidade.
 */
export function PressableScale({ children, style, onPressIn, onPressOut, ...props }: Props) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      {...props}
      pressRetentionOffset={16}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
    >
      <Animated.View
        style={[
          reduced ? fadeRest : scaleRest,
          pressed && (reduced ? fadePressed : scalePressed),
          style,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

// Estilos CSS do Reanimated: tipados por CSSStyle (o StyleSheet do RN tipa transition* como string).
const scaleRest = {
  transform: [{ scale: 1 }],
  transitionProperty: "transform",
  transitionDuration: motion.pressRelease,
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

const scalePressed = {
  transform: [{ scale: motion.pressScale }],
  transitionDuration: motion.press,
} satisfies CSSStyle<ViewStyle>;

const fadeRest = {
  opacity: 1,
  transitionProperty: "opacity",
  transitionDuration: motion.fast,
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

const fadePressed = { opacity: 0.7 } satisfies CSSStyle<ViewStyle>;
