import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { defaultPreferences, parsePreferences, type Preferences } from "@/domain/preferences";

// Preferências do aparelho (tema e avisos). Não são segredo, por isso AsyncStorage; token nunca vem
// para cá (vai para o expo-secure-store, P0-8). Estado só do cliente: não passa pelo TanStack Query.
const storageKey = "jambu.preferences.v1";

let current: Preferences = defaultPreferences;
let changedBeforeLoad = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const read = () => current;

/** Lê o que está guardado, uma vez. Se a pessoa já mudou algo antes de terminar, vale a mudança. */
export function loadPreferences() {
  loading ??= AsyncStorage.getItem(storageKey)
    .then((raw) => {
      if (changedBeforeLoad) return;
      current = parsePreferences(raw);
      emit();
    })
    .catch(() => {});
  return loading;
}

export function updatePreferences(change: (preferences: Preferences) => Preferences) {
  changedBeforeLoad = true;
  current = change(current);
  emit();
  // Falhar ao gravar não trava a tela: a escolha vale nesta sessão e volta ao padrão na próxima.
  AsyncStorage.setItem(storageKey, JSON.stringify(current)).catch(() => {});
}

export const usePreferences = () => useSyncExternalStore(subscribe, read, read);
