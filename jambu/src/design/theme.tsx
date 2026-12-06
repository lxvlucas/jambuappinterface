import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import * as SystemUI from "expo-system-ui";
import { AccessibilityInfo, Platform, useColorScheme } from "react-native";
import { loadPreferences, updatePreferences, usePreferences } from "@/data/preferences-store";
import type { ThemePreference } from "@/domain/preferences";
import { palette, type ThemeColors } from "./tokens";
import { setWebPageColor } from "./web-page-color";

export type { ThemeColors } from "./tokens";
export type { ThemePreference } from "@/domain/preferences";

type Theme = {
  colors: ThemeColors;
  dark: boolean;
  preference: ThemePreference;
  setPreference: (theme: ThemePreference) => void;
  reducedMotion: boolean;
};

const ThemeContext = createContext<Theme | null>(null);

function useAccessibilityFlag(
  read: () => Promise<boolean>,
  event: "reduceMotionChanged" | "reduceTransparencyChanged",
  supported = true,
) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (!supported) return;
    let active = true;
    read().then((value) => {
      if (active) setEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener(event, setEnabled);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [read, event, supported]);
  return enabled;
}

const readReduceMotion = () => AccessibilityInfo.isReduceMotionEnabled();
const readReduceTransparency = () => AccessibilityInfo.isReduceTransparencyEnabled();

/** "Reduzir transparência" existe só no iOS; fora dele a API nem existe (o web quebra), então é false. */
export const useReduceTransparency = () =>
  useAccessibilityFlag(readReduceTransparency, "reduceTransparencyChanged", Platform.OS === "ios");

// A preferência de tema vem das Configurações e fica guardada no aparelho (data/preferences-store).
export function JambuThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const preference = usePreferences().theme;
  const setPreference = (theme: ThemePreference) => updatePreferences((current) => ({ ...current, theme }));
  useEffect(() => {
    void loadPreferences();
  }, []);
  const reducedMotion = useAccessibilityFlag(readReduceMotion, "reduceMotionChanged");
  const dark = preference === "system" ? system !== "light" : preference === "dark";
  // Fundo da raiz nativa (atrás de todas as telas). Sem isto, o Android mostra a janela branca
  // nas transições de volta, quando a tela que sai é desmontada antes da animação terminar.
  useEffect(() => {
    const background = palette[dark ? "dark" : "light"].background;
    SystemUI.setBackgroundColorAsync(background).catch(() => {});
    if (Platform.OS === "web") setWebPageColor(background);
  }, [dark]);
  return (
    <ThemeContext.Provider
      value={{ colors: palette[dark ? "dark" : "light"], dark, preference, setPreference, reducedMotion }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useJambuTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("JambuThemeProvider ausente");
  return theme;
}

/** Visualizador de fotos: tela escura sem trocar o tema escolhido pela pessoa. */
export function DarkSurface({ children }: { children: ReactNode }) {
  const theme = useJambuTheme();
  return (
    <ThemeContext.Provider value={{ ...theme, colors: palette.dark, dark: true }}>
      {children}
    </ThemeContext.Provider>
  );
}
