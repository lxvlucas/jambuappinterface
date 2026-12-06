import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";
import { useContentWidth } from "./shell-layout";

// Estilo CSS do Reanimated: tipado por CSSStyle (o StyleSheet do RN tipa transition* como string).
const indicatorTransition = {
  transitionProperty: "transform",
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

type Props<T extends string> = {
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Margem lateral da barra (o feed usa a largura toda; a Eatlist, 16). */
  inset?: number;
};

/**
 * Abas internas (Para você · Seguindo, Listas · Meals · Restaurantes). O conteúdo troca sem
 * animação; só o indicador desliza, 200 ms ease.out (motion.md).
 */
export function TabBar<T extends string>({ tabs, value, onChange, inset = 0 }: Props<T>) {
  const { colors } = useJambuTheme();
  const width = useContentWidth();
  const reduced = useReducedMotion();
  const tabWidth = (width - inset * 2) / tabs.length;
  const index = Math.max(0, tabs.findIndex((tab) => tab.value === value));
  return (
    <View accessibilityRole="tablist" style={[styles.tabs, { marginHorizontal: inset }]}>
      {tabs.map((tab) => {
        const selected = tab.value === value;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.value)}
            style={styles.tab}
          >
            <AppText variant="feedAction" tone={selected ? "ink" : "muted"}>
              {tab.label}
            </AppText>
          </Pressable>
        );
      })}
      {inset > 0 ? <View pointerEvents="none" style={[styles.baseline, { backgroundColor: colors.line }]} /> : null}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.indicator,
          indicatorTransition,
          {
            width: tabWidth,
            backgroundColor: colors.ink,
            transform: [{ translateX: index * tabWidth }],
            transitionDuration: reduced ? 0 : motion.fast,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { height: 44, flexDirection: "row" },
  tab: { flex: 1, alignItems: "center", justifyContent: "center" },
  baseline: { position: "absolute", left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth * 2 },
  indicator: { position: "absolute", left: 0, bottom: 0, height: 2 },
});
