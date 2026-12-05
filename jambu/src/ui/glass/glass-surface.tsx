import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { useState, type ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useJambuTheme, useReduceTransparency, type ThemeColors } from "@/design/theme";
import { floatingShadow } from "@/design/tokens";
import { glassMode, rimRadius } from "./glass-mode";

/**
 * - bar: navbar flutuante (vidro/navbar · vidro/android)
 * - button: botões sobre foto, como fechar e as ações do visualizador (vidro/botao)
 * - selection: pílula da aba ativa (vidro/selecao-ios · vidro/selecao)
 * - frost: barra de comentário e cartão de resposta (Figma "Jambu / Glass / Frost")
 */
export type GlassVariant = "bar" | "button" | "selection" | "frost";

type Props = {
  variant: GlassVariant;
  /**
   * Vidro interativo do iOS 26 (reage ao toque). Padrão: sim para botões (button/frost).
   * Campos de texto passam false: o vidro interativo consome o primeiro toque para a própria
   * animação e o campo só recebia o foco no segundo.
   */
  interactive?: boolean;
  /**
   * false: nunca usa o Liquid Glass nativo, só o preenchimento translúcido com o traçado Frost.
   * Para botões sobre foto dentro de um card recortado (overflow hidden): ali o GlassView do iOS
   * não desenhava e o botão ficava só com o ícone.
   */
  liquid?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

// A disponibilidade não muda com o app aberto: lê uma vez. Só o iOS tem essas APIs.
const ios = Platform.OS === "ios";
const liquidGlassAvailable = ios && isLiquidGlassAvailable();
const glassApiAvailable = ios && isGlassEffectAPIAvailable();

const translucentFill = (glass: ThemeColors["glass"], variant: GlassVariant) =>
  ({ bar: glass.android, button: glass.button, selection: glass.selection, frost: glass.android })[variant];

/**
 * Traçado de vidro do Frost (Figma: 0,5 px por dentro, gradiente angular com brilho nos cantos
 * superior esquerdo e inferior direito, transparente nos outros dois). O RN não tem gradiente
 * angular; esse padrão é uma diagonal de 135° — claro, transparente no meio, claro.
 */
function FrostRim({ radius }: { radius: number }) {
  const { dark } = useJambuTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const rim = dark ? "#F7FAF5" : "#072C0D";
  const strength = dark ? 1 : 0.6; // no claro, o mesmo brilho em verde-escuro fica mais leve
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setSize({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })}
    >
      {size.width > 0 ? (
        <Svg width={size.width} height={size.height}>
          <Defs>
            <LinearGradient id="frost-rim" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={rim} stopOpacity={0.7 * strength} />
              <Stop offset="0.18" stopColor={rim} stopOpacity={0.4 * strength} />
              <Stop offset="0.32" stopColor={rim} stopOpacity={0.12 * strength} />
              <Stop offset="0.42" stopColor={rim} stopOpacity={0} />
              <Stop offset="0.58" stopColor={rim} stopOpacity={0} />
              <Stop offset="0.68" stopColor={rim} stopOpacity={0.12 * strength} />
              <Stop offset="0.82" stopColor={rim} stopOpacity={0.3 * strength} />
              <Stop offset="1" stopColor={rim} stopOpacity={0.45 * strength} />
            </LinearGradient>
          </Defs>
          <Rect
            x={0.25}
            y={0.25}
            width={size.width - 0.5}
            height={size.height - 0.5}
            rx={rimRadius(radius, size.width, size.height)}
            ry={rimRadius(radius, size.width, size.height)}
            fill="none"
            stroke="url(#frost-rim)"
            strokeWidth={0.5}
          />
        </Svg>
      ) : null}
    </View>
  );
}

/**
 * Superfície de vidro. No iOS 26 usa o Liquid Glass nativo (GlassView). No Android, no iOS
 * antigo e com "Reduzir transparência", usa a superfície do Figma — no Frost, preenchimento
 * vidro/android com o traçado de vidro. Sem blur no Android de propósito: a barra se move com o
 * teclado, e mover um blur no Android o recalcula a cada frame (e sob 76% de preenchimento o
 * desfoque de 2 do Figma nem aparece).
 *
 * Cuidado: o GlassView não renderiza com opacidade < 1 nele ou num pai. Para aparecer/sumir,
 * anime a opacidade de um wrapper e troque o glassEffectStyle para 'none' (doc do SDK 58).
 */
export function GlassSurface({ variant, interactive, liquid = true, style, children }: Props) {
  const { colors, dark } = useJambuTheme();
  const reduceTransparency = useReduceTransparency();
  const mode = glassMode({
    platform: Platform.OS,
    liquidGlassAvailable,
    glassApiAvailable,
    reduceTransparency,
  });

  if (mode === "liquid" && liquid) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme={dark ? "dark" : "light"}
        tintColor={variant === "selection" ? colors.glass.selectionIos : undefined}
        isInteractive={interactive ?? (variant === "button" || variant === "frost")}
        style={style}
      >
        {children}
      </GlassView>
    );
  }

  const radius = StyleSheet.flatten(style)?.borderRadius;
  return (
    <View
      style={[
        { backgroundColor: translucentFill(colors.glass, variant) },
        variant === "bar" && {
          borderWidth: StyleSheet.hairlineWidth,
          // Android: contorno vidro/frost-borda (Figma "Jambu / Navbar / Android").
          borderColor: Platform.OS === "android" ? colors.glass.frostBorder : colors.glass.navbarBorder,
          boxShadow: floatingShadow(colors.shadowFloating),
        },
        style,
      ]}
    >
      {variant === "frost" ? <FrostRim radius={typeof radius === "number" ? radius : 0} /> : null}
      {children}
    </View>
  );
}
