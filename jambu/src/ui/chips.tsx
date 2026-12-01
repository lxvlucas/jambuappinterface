import { Pressable, ScrollView, StyleSheet } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";

type Props<T extends string> = {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * Filtros em pílula (Figma: restaurante "Mais recentes…", Explorar "Tudo · Pratos…"): o escolhido
 * fica cheio (cor/texto), os outros só com contorno. Rola para o lado se não couber.
 */
export function Chips<T extends string>({ options, value, onChange }: Props<T>) {
  const { colors } = useJambuTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            style={[styles.chip, selected ? { backgroundColor: colors.ink } : { borderWidth: 1, borderColor: colors.line }]}
          >
            <AppText variant="postControl" style={{ color: selected ? colors.background : colors.ink }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
