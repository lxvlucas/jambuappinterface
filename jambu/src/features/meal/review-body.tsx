import { Linking, StyleSheet, Text } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { type as typography } from "@/design/tokens";
import type { ReviewMark } from "@/domain/jambu";
import { reviewSegments, safeExternalUrl } from "@/domain/review-document";

type Props = {
  text: string;
  marks: readonly ReviewMark[];
  /** Menção a prato: abre o prato (visualizador, entrega 3c). Sem handler, só destaque visual. */
  onOpenDish?: (dishId: string) => void;
};

/** Relato com as marcas do autor: negrito, itálico, link e menção a prato (verde sublinhado). */
export function ReviewBody({ text, marks, onOpenDish }: Props) {
  const { colors } = useJambuTheme();
  return (
    <Text style={[typography.postReview, { color: colors.ink }]} maxFontSizeMultiplier={1.6}>
      {reviewSegments({ text, marks: [...marks] }).map((segment, index) => {
        const bold = segment.marks.some((mark) => mark.type === "bold");
        const italic = segment.marks.some((mark) => mark.type === "italic");
        const dish = segment.marks.find((mark) => mark.type === "dish");
        const link = segment.marks.find((mark) => mark.type === "link");
        const url = link?.type === "link" ? safeExternalUrl(link.url) : null;
        const style = [
          bold && styles.bold,
          italic && styles.italic,
          (dish || url) && [styles.link, { color: colors.action }],
        ];
        const onPress =
          dish?.type === "dish" && onOpenDish
            ? () => onOpenDish(dish.dishId)
            : url
              ? () => void Linking.openURL(url)
              : undefined;
        return (
          <Text
            key={index}
            style={style}
            onPress={onPress}
            accessibilityRole={onPress ? "link" : undefined}
          >
            {segment.text}
          </Text>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  link: { textDecorationLine: "underline" },
});
