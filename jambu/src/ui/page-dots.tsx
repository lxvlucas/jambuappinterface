import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { radius } from "@/design/tokens";

// Indicador de páginas (pratos do post e do visualizador): cápsula de fundo + bolinhas.
// A atual fica no tamanho cheio; as outras, 25% menores. Troca por transição CSS (200 ms, ease.out):
// é uma mudança de estado, sem dedo, então não precisa de shared value.
const dotSize = 8;
const inactiveScale = 0.75;
const dotGap = 4;
const capsulePadding = 4;

const dotTransition = {
  transitionProperty: ["transform", "backgroundColor"],
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

type Props = {
  count: number;
  current: number;
  /** "media": por cima de foto (cápsula escura); "surface": sobre o fundo da tela. */
  on?: "media" | "surface";
  /** Com isto, cada bolinha vira um botão que leva àquele prato. */
  onSelect?: (index: number) => void;
  /** Nome de cada página para o leitor de tela (ex.: o nome do prato). */
  labelFor?: (index: number) => string;
};

export function PageDots({ count, current, on = "surface", onSelect, labelFor }: Props) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  const fill = on === "media" ? colors.scrim : colors.glass.selection;
  const interactive = Boolean(onSelect);
  return (
    <View style={styles.row}>
      <View
        accessible={!interactive}
        accessibilityLabel={interactive ? undefined : `Prato ${current + 1} de ${count}`}
        style={[styles.capsule, { backgroundColor: fill }]}
      >
        {Array.from({ length: count }, (_, index) => {
          const active = index === current;
          const dot = (
            <Animated.View
              style={[
                styles.dot,
                dotTransition,
                {
                  backgroundColor: active ? colors.ink : colors.muted,
                  transform: [{ scale: active ? 1 : inactiveScale }],
                  transitionDuration: reduced ? 0 : motion.fast,
                },
              ]}
            />
          );
          if (!onSelect) return <View key={index}>{dot}</View>;
          const name = labelFor?.(index);
          return (
            <Pressable
              key={index}
              onPress={() => onSelect(index)}
              hitSlop={{ top: 16, bottom: 16, left: dotGap / 2, right: dotGap / 2 }}
              accessibilityRole="button"
              accessibilityLabel={`Prato ${index + 1} de ${count}${name ? `: ${name}` : ""}`}
              accessibilityState={{ selected: active }}
            >
              {dot}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: "center" },
  capsule: {
    flexDirection: "row",
    alignItems: "center",
    gap: dotGap,
    padding: capsulePadding,
    borderRadius: radius.full,
  },
  dot: { width: dotSize, height: dotSize, borderRadius: dotSize / 2 },
});
