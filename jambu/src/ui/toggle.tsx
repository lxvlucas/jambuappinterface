import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { Icon } from "./icon";

// Figma "Alternar indicação": alvo 48, trilho 44 × 28, bolinha 22. Ligado: trilho nota/5, bolinha
// cor/sobre-acao com check dourado; desligado: trilho cor/elevado, bolinha cor/texto.
// Troca de estado sem dedo arrastando → transição CSS curta (200 ms, ease.out).
const travel = 16;

const knobTransition = {
  transitionProperty: ["transform", "backgroundColor"],
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;
const trackTransition = {
  transitionProperty: "backgroundColor",
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

type Props = { value: boolean; onChange: (value: boolean) => void; label: string };

export function Toggle({ value, onChange, label }: Props) {
  const { colors, dark } = useJambuTheme();
  // No claro, cor/elevado é branco — some no fundo branco. O trilho desligado usa cor/linha.
  const offTrack = dark ? colors.raised : colors.line;
  const reduced = useReducedMotion();
  const duration = reduced ? 0 : motion.fast;
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      style={styles.target}
    >
      <Animated.View
        style={[
          styles.track,
          trackTransition,
          { backgroundColor: value ? colors.rating[5] : offTrack, transitionDuration: duration },
        ]}
      >
        <Animated.View
          style={[
            styles.knob,
            knobTransition,
            {
              backgroundColor: value ? colors.onAction : colors.ink,
              transform: [{ translateX: value ? travel : 0 }],
              transitionDuration: duration,
            },
          ]}
        >
          {value ? (
            <View style={styles.check}>
              <Icon name="check" size={10} color={colors.award} />
            </View>
          ) : null}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  track: { width: 44, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  check: { width: 10, height: 10 },
});
