import { useState, type ComponentRef, type RefObject } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { type as typography } from "@/design/tokens";
import { AppText } from "./app-text";

type Props = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  /** Texto abaixo da caixa (some quando há erro). */
  help?: string;
  /** Erro: borda e texto em cor/erro, no lugar da ajuda. */
  error?: string | null;
  /** Senha: esconde o texto e mostra "Mostrar/Ocultar" dentro da caixa. */
  secret?: boolean;
  inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
};

/**
 * "Jambu / Campo" (Figma): rótulo acima, caixa pill de 52 em cor/superficie, ajuda ou erro abaixo.
 * Com `multiline`, a caixa tem 120 de altura mínima e cresce com o texto.
 * Estados: padrão (borda cor/linha 1), foco (cor/acao 1,5) e erro (cor/erro 1,5). A borda não
 * anima: o foco troca dezenas de vezes num formulário e a mudança imediata lê melhor.
 */
export function TextField({ label, help, error, secret = false, inputRef, onFocus, onBlur, ...input }: Props) {
  const { colors } = useJambuTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const borderColor = error ? colors.error : focused ? colors.action : colors.line;
  const below = error ?? help;

  return (
    <View style={styles.wrap}>
      <AppText variant="fieldLabel" tone="muted" maxFontSizeMultiplier={1.4}>
        {label}
      </AppText>
      <View
        style={[
          styles.box,
          input.multiline && styles.boxMultiline,
          { backgroundColor: colors.surface, borderColor, borderWidth: error || focused ? 1.5 : 1 },
        ]}
      >
        <TextInput
          ref={inputRef}
          {...input}
          secureTextEntry={secret && !revealed}
          placeholderTextColor={colors.muted}
          selectionColor={colors.action}
          maxFontSizeMultiplier={1.4}
          accessibilityLabel={label}
          accessibilityHint={error ?? help}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[typography.fieldValue, styles.input, input.multiline && styles.inputMultiline, { color: colors.ink }]}
        />
        {secret ? (
          <Pressable
            onPress={() => setRevealed((value) => !value)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Ocultar senha" : "Mostrar senha"}
          >
            <AppText variant="reviewAction" tone="muted" maxFontSizeMultiplier={1.3}>
              {revealed ? "Ocultar" : "Mostrar"}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {below ? (
        <AppText
          variant="fieldHelp"
          tone={error ? "error" : "muted"}
          accessibilityLiveRegion={error ? "polite" : "none"}
        >
          {below}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  box: {
    height: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  // Sem padding vertical: a caixa já tem 52 e o texto centraliza nela.
  // outlineWidth 0: na web o navegador desenhava o próprio contorno de foco por cima da borda.
  input: { flex: 1, height: "100%", paddingVertical: 0, outlineWidth: 0, outlineColor: "transparent" },
  // Multilinha (Bio): caixa de 120 que cresce com o texto, cantos de 20 e o texto começando no alto.
  boxMultiline: { height: undefined, minHeight: 120, borderRadius: 20, paddingVertical: 14, alignItems: "flex-start" },
  inputMultiline: { height: undefined, alignSelf: "stretch", textAlignVertical: "top" },
});
