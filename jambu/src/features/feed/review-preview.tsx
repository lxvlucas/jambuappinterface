import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { type as typography } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { previewLines } from "./preview-lines";

type Props = { text: string; onOpen: () => void };

/**
 * Prévia da crítica: um Text invisível mede as linhas na largura real (onTextLayout);
 * previewLines decide entre mostrar inteira ou 2 linhas + 3ª cortada com "Ver crítica".
 * Até medir, mostra até 3 linhas: a altura é a mesma, então nada pula.
 */
export function ReviewPreview({ text, onOpen }: Props) {
  const [measured, setMeasured] = useState<{ text: string; lines: string[] } | null>(null);
  const preview = measured?.text === text ? previewLines(measured.lines) : null;
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="link"
      accessibilityLabel={`${text}. Ver crítica`}
      style={styles.block}
    >
      <Text
        style={[typography.feedReviewPreview, styles.measure]}
        maxFontSizeMultiplier={1.6}
        onTextLayout={(event) =>
          setMeasured({ text, lines: event.nativeEvent.lines.map((line) => line.text) })
        }
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {text}
      </Text>
      {preview?.last == null ? (
        <AppText variant="feedReviewPreview" numberOfLines={3}>
          {text}
        </AppText>
      ) : (
        <>
          {preview.full.map((line, index) => (
            <AppText key={index} variant="feedReviewPreview" numberOfLines={1}>
              {line.trimEnd()}
            </AppText>
          ))}
          <View style={styles.lastLine}>
            <AppText variant="feedReviewPreview" numberOfLines={1} style={styles.rest}>
              {preview.last}
            </AppText>
            <AppText variant="feedReviewPreview" style={styles.more}>
              Ver crítica
            </AppText>
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: "stretch" },
  measure: { position: "absolute", left: 0, right: 0, opacity: 0 },
  lastLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  rest: { flex: 1 },
  more: { fontWeight: "500" },
});
