import { Platform, useWindowDimensions } from "react-native";

// Layout do site no PC: navegação à esquerda, conteúdo numa coluna central (como um feed web)
// e o perfil de quem está logado à direita. No celular e no app nativo, tudo como antes.

/** A partir desta largura (px), a web mostra as três colunas. */
export const desktopBreakpoint = 1024;
const columnMax = 600;
/** Espaço mínimo de cada lateral: a central encolhe antes de apertar a navegação e o perfil. */
const sideMin = 200;

export type ShellLayout = {
  desktop: boolean;
  /** Largura da área onde as telas desenham: a coluna central no PC, a tela toda fora dele. */
  contentWidth: number;
};

export function shellLayout(width: number, platform: string): ShellLayout {
  const desktop = platform === "web" && width >= desktopBreakpoint;
  return { desktop, contentWidth: desktop ? Math.min(columnMax, width - sideMin * 2) : width };
}

export function useShellLayout(): ShellLayout {
  const { width } = useWindowDimensions();
  return shellLayout(width, Platform.OS);
}

/** Use no lugar de `useWindowDimensions().width` para medir fotos e grades das telas. */
export function useContentWidth(): number {
  return useShellLayout().contentWidth;
}
