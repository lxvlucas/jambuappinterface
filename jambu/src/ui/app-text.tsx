import { Text, type TextProps } from "react-native";
import { useJambuTheme, type ThemeColors } from "@/design/theme";
import { type as typography } from "@/design/tokens";

type Tone = "ink" | "muted" | "action" | "onAction" | "error" | "positive";

type Props = TextProps & {
  variant: keyof typeof typography;
  tone?: Tone;
};

const toneColor = (colors: ThemeColors, tone: Tone) => colors[tone];

/** Texto com os estilos do Figma. A fonte acompanha o tamanho do sistema até 1,6×. */
export function AppText({ variant, tone = "ink", style, maxFontSizeMultiplier = 1.6, ...props }: Props) {
  const { colors } = useJambuTheme();
  return (
    <Text
      {...props}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color: toneColor(colors, tone) }, style]}
    />
  );
}
