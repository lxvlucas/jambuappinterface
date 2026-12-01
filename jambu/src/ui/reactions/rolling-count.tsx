import { useState } from "react";
import { StyleSheet, View, type TextStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import { type as typography } from "@/design/tokens";
import { rollDigits, type DigitColumn } from "./roll-digits";

// motion.md "Contador de curtidas": cada dígito que muda rola 280 ms (ease.out), da direita para a
// esquerda com 70 ms por casa; os que não mudam ficam parados. Coluna com overflow hidden.
const rollDuration = 280;

type Props = {
  value: number;
  /** Mesmo papel do itemId dos ícones: célula reciclada para outro post não rola. */
  itemId: string;
  variant?: "feedMeta";
  active?: boolean;
};

function slide(direction: "down" | "up", distance: number, leaving: boolean) {
  const sign = direction === "down" ? 1 : -1;
  const offset = sign * distance;
  const keyframes = leaving
    ? { from: { opacity: 1, transform: [{ translateY: 0 }] }, to: { opacity: 0, transform: [{ translateY: offset }] } }
    : { from: { opacity: 0, transform: [{ translateY: -offset }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } };
  return {
    animationName: keyframes,
    animationDuration: rollDuration,
    animationTimingFunction: cssEaseOut,
    // both: o novo fica escondido durante o atraso e o antigo continua escondido depois.
    animationFillMode: "both",
  } satisfies CSSStyle<TextStyle>;
}

function Column({ column, changeKey, text, lineHeight }: {
  column: DigitColumn;
  changeKey: number;
  text: TextStyle;
  lineHeight: number;
}) {
  if (!column.direction) return <Animated.Text style={text}>{column.to}</Animated.Text>;
  const delay = { animationDelay: column.delay };
  return (
    <View style={[styles.column, { height: lineHeight }]}>
      {column.to !== null ? (
        <Animated.Text key={`in-${changeKey}`} style={[text, slide(column.direction, lineHeight, false), delay]}>
          {column.to}
        </Animated.Text>
      ) : null}
      {column.from !== null ? (
        <Animated.Text
          key={`out-${changeKey}`}
          style={[text, column.to !== null && styles.leaving, slide(column.direction, lineHeight, true), delay]}
        >
          {column.from}
        </Animated.Text>
      ) : null}
    </View>
  );
}

/** Número que rola dígito a dígito quando muda (curtidas). Sem animação ao trocar de post. */
export function RollingCount({ value, itemId, variant = "feedMeta", active = false }: Props) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  // Estado derivado durante o render (não em efeito): guarda o valor anterior do mesmo item.
  const [shown, setShown] = useState({ value, itemId, from: null as number | null, key: 0 });
  if (shown.value !== value || shown.itemId !== itemId) {
    setShown({ value, itemId, from: shown.itemId === itemId ? shown.value : null, key: shown.key + 1 });
  }
  const base = typography[variant];
  const text: TextStyle = { ...base, color: active ? colors.action : colors.muted, fontVariant: ["tabular-nums"] };
  if (reduced || shown.from === null || shown.from === value) {
    return <Animated.Text style={text}>{value}</Animated.Text>;
  }
  return (
    <View style={styles.row} accessible={false}>
      {rollDigits(shown.from, value).map((column) => (
        <Column key={column.place} column={column} changeKey={shown.key} text={text} lineHeight={base.lineHeight} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  column: { overflow: "hidden" },
  leaving: { position: "absolute", left: 0, top: 0 },
});
