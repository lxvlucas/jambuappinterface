import Constants from "expo-constants";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSessao } from "@/data/auth/auth-provider";
import { updatePreferences, usePreferences } from "@/data/preferences-store";
import { useJambuTheme, type ThemePreference } from "@/design/theme";
import type { Preferences } from "@/domain/preferences";
import { AppText } from "@/ui/app-text";
import { BottomSheet } from "@/ui/bottom-sheet";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { SettingsGroup, SettingsRow, SettingsToggleRow } from "./settings-rows";

const themes: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "Sistema" },
  { value: "dark", label: "Escuro" },
  { value: "light", label: "Claro" },
];
const themeLabel = (value: ThemePreference) => themes.find((theme) => theme.value === value)!.label;
const needsLogin = "E-mail e senha: disponível em breve.";

function ThemeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors, preference, setPreference } = useJambuTheme();
  return (
    <BottomSheet visible={visible} title="Tema" onClose={onClose}>
      <View accessibilityRole="radiogroup">
        {themes.map((theme) => {
          const selected = theme.value === preference;
          return (
            <Pressable
              key={theme.value}
              onPress={() => {
                setPreference(theme.value);
                onClose();
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <AppText variant="reviewBody" style={styles.flex}>
                {theme.label}
              </AppText>
              {selected ? <Icon name="check" size={20} color={colors.action} /> : null}
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

/** Configurações (Figma "Configurações · iOS"). Abre pelo menu do perfil. */
export function SettingsScreen() {
  const { colors, preference } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { notify } = usePreferences();
  const { sessao } = useSessao();
  const [choosingTheme, setChoosingTheme] = useState(false);
  const setNotify = (key: keyof Preferences["notify"]) => (value: boolean) =>
    updatePreferences((current) => ({ ...current, notify: { ...current.notify, [key]: value } }));

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Enter index={0} style={[styles.top, { paddingTop: insets.top + 4 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
          <Icon name="back" size={24} color={colors.ink} />
        </Pressable>
        <AppText variant="reviewHeader" accessibilityRole="header">
          Configurações
        </AppText>
      </Enter>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <SettingsGroup title="Conta" footer={needsLogin}>
          <SettingsRow label="Editar perfil" onPress={() => pushOnce("/edit-profile")} />
          <SettingsRow label="E-mail" disabled />
          <SettingsRow label="Senha" disabled />
        </SettingsGroup>
        <SettingsGroup title="Aparência">
          <SettingsRow label="Tema" value={themeLabel(preference)} onPress={() => setChoosingTheme(true)} />
        </SettingsGroup>
        <SettingsGroup title="Notificações" footer="Valem para os avisos no celular, que chegam junto com o login.">
          <SettingsToggleRow label="Curtidas" value={notify.likes} onChange={setNotify("likes")} />
          <SettingsToggleRow label="Comentários e respostas" value={notify.comments} onChange={setNotify("comments")} />
          <SettingsToggleRow label="Novos seguidores" value={notify.follows} onChange={setNotify("follows")} />
        </SettingsGroup>
        <SettingsGroup title="Segurança" footer={needsLogin}>
          <SettingsRow label="Contas bloqueadas" disabled />
          <SettingsRow label="Sessões ativas" disabled />
        </SettingsGroup>
        <SettingsGroup title="Sobre" footer="Termos e política entram antes da publicação.">
          <SettingsRow label="Termos de uso" disabled />
          <SettingsRow label="Política de privacidade" disabled />
          <SettingsRow label="Versão" value={Constants.expoConfig?.version ?? "—"} />
        </SettingsGroup>
        <SettingsGroup title="Sessão" footer={needsLogin}>
          {/* Sair revoga a sessão e apaga o refresh do aparelho; o guard da navegação leva ao login. */}
          <SettingsRow label="Sair" destructive onPress={() => void sessao.sair()} />
          <SettingsRow label="Excluir conta" disabled destructive />
        </SettingsGroup>
      </ScrollView>
      <ThemeSheet visible={choosingTheme} onClose={() => setChoosingTheme(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 4, paddingLeft: 8, paddingRight: 16, paddingBottom: 4 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 16, paddingTop: 12, gap: 24 },
  option: { minHeight: 52, flexDirection: "row", alignItems: "center" },
  pressed: { opacity: 0.7 },
});
