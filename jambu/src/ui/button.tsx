import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";
import { GlassSurface } from "./glass/glass-surface";
import { PressableScale } from "./pressable-scale";

/**
 * "Jambu / Botão" (Figma): altura 52 (≥ 48 no Android), cantos cheios.
 * - primary: cor/acao — a ação principal da tela
 * - glass: vidro Frost — ação de passo (ex.: "Próximo")
 * - outline: contorno — ação secundária (ex.: "Abrir Ajustes")
 * Carregando: spinner + texto e o toque fica bloqueado (sem envio duplo).
 */
type Props = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "glass" | "outline";
  /** "small": 40 de altura (ações do perfil e do restaurante); "medium": 48 (barra do seletor de lista). */
  size?: "regular" | "medium" | "small";
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({ label, onPress, variant = "primary", size = "regular", loading = false, disabled = false, icon, style, accessibilityHint }: Props) {
  const { colors } = useJambuTheme();
  const blocked = disabled || loading;
  const tone = variant === "primary" ? "onAction" : "ink";
  const content = (
    <>
      {loading ? <ActivityIndicator size="small" color={variant === "primary" ? colors.onAction : colors.ink} /> : null}
      {/* Altura fixa: o rótulo fica numa linha só. Com a fonte grande do sistema (S24), "Compartilhar
          perfil" quebrava e era cortado embaixo; agora encolhe um pouco para caber. */}
      <AppText
        variant="button"
        tone={tone}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        maxFontSizeMultiplier={1.3}
        style={styles.label}
      >
        {label}
      </AppText>
      {loading ? null : icon}
    </>
  );
  // `style` é do lugar do botão no layout (flex: 1 numa linha, margem): vai numa View por fora.
  // No PressableScale ele caía na view animada de dentro, e o Pressable — o filho de verdade da
  // linha — ficava do tamanho do texto (os botões do perfil e do restaurante não enchiam a linha).
  return (
    <View style={style}>
      <PressableScale
        onPress={onPress}
        disabled={blocked}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: blocked, busy: loading }}
        style={disabled && !loading ? styles.disabled : undefined}
      >
        {variant === "glass" ? (
          <GlassSurface variant="frost" style={[styles.base, size === "small" && styles.small, size === "medium" && styles.medium]}>
            {content}
          </GlassSurface>
        ) : (
          <View
            style={[
              styles.base,
              size === "small" && styles.small,
              size === "medium" && styles.medium,
              variant === "primary"
                ? { backgroundColor: colors.action }
                : { borderWidth: 1, borderColor: colors.outline },
            ]}
          >
            {content}
          </View>
        )}
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  small: { height: 40, borderRadius: 20, paddingHorizontal: 16 },
  medium: { height: 48, borderRadius: 24, paddingHorizontal: 20 },
  label: { flexShrink: 1 },
  // Figma: desabilitado a 40% — e o motivo sempre perto do botão.
  disabled: { opacity: 0.4 },
});
