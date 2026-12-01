import { Children, Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { Toggle } from "@/ui/toggle";

/** Figma "Grupo / …": título pequeno em cima, cartão com cantos de 16 e linhas separadas por 1 px. */
export function SettingsGroup({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  const { colors } = useJambuTheme();
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      <AppText variant="reviewLabel" tone="muted" accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </AppText>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 ? <View style={[styles.separator, { backgroundColor: colors.line }]} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {footer ? (
        <AppText variant="reviewItemMeta" tone="muted" style={styles.footer}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}

type RowProps = {
  label: string;
  value?: string;
  onPress?: () => void;
  /** Sem login/API ainda: a linha aparece apagada e não responde (o motivo vai no rodapé do grupo). */
  disabled?: boolean;
  destructive?: boolean;
};

/** Linha com seta (e um valor à direita), 52 de altura. Sem `onPress`, é só informação (Versão). */
export function SettingsRow({ label, value, onPress, disabled = false, destructive = false }: RowProps) {
  const { colors } = useJambuTheme();
  const tappable = !!onPress || disabled;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || disabled}
      accessibilityRole={tappable ? "button" : "text"}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityState={tappable ? { disabled } : undefined}
      style={({ pressed }) => [styles.row, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <AppText variant="reviewBody" tone={destructive ? "error" : "ink"} style={styles.label} numberOfLines={1}>
        {label}
      </AppText>
      {value ? (
        <AppText variant="feedBody" tone="muted" numberOfLines={1}>
          {value}
        </AppText>
      ) : null}
      {tappable && !destructive ? <Icon name="chevron-right" size={20} color={colors.muted} /> : null}
    </Pressable>
  );
}

/** Linha com chave liga/desliga (Figma "Jambu / Toggle"). */
export function SettingsToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={[styles.row, styles.toggleRow]}>
      <AppText variant="reviewBody" style={styles.label} numberOfLines={1}>
        {label}
      </AppText>
      <Toggle value={value} onChange={onChange} label={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  groupTitle: { paddingHorizontal: 0 },
  card: { borderRadius: 16, overflow: "hidden" },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 16 },
  footer: { paddingHorizontal: 4 },
  row: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  toggleRow: { paddingRight: 8 },
  label: { flex: 1 },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
});
