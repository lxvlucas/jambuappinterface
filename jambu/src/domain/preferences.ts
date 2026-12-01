// Preferências do aparelho (Configurações): tema e quais avisos receber. Não são segredo.

export type ThemePreference = "system" | "light" | "dark";
export type Preferences = {
  theme: ThemePreference;
  notify: { likes: boolean; comments: boolean; follows: boolean };
};

export const defaultPreferences: Preferences = {
  theme: "system",
  notify: { likes: true, comments: true, follows: true },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isTheme = (value: unknown): value is ThemePreference => value === "system" || value === "light" || value === "dark";
const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

/**
 * Lê o que está guardado no aparelho. Tudo que vem de fora é desconfiado: campo inválido volta ao
 * padrão sem derrubar os outros, e texto corrompido vira o padrão inteiro.
 */
export function parsePreferences(raw: string | null): Preferences {
  if (raw === null) return defaultPreferences;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return defaultPreferences;
  }
  if (!isRecord(data)) return defaultPreferences;
  const notify = isRecord(data.notify) ? data.notify : {};
  const base = defaultPreferences.notify;
  return {
    theme: isTheme(data.theme) ? data.theme : defaultPreferences.theme,
    notify: {
      likes: flag(notify.likes, base.likes),
      comments: flag(notify.comments, base.comments),
      follows: flag(notify.follows, base.follows),
    },
  };
}
