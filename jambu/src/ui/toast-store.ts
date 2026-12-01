export type Toast = { id: number; message: string; tone: "success" | "error" };

/**
 * Um aviso por vez (o novo troca o atual), que some sozinho depois de `duration` ms.
 * Formato de store externo (subscribe + getSnapshot) para o useSyncExternalStore do React.
 */
export function createToastStore(duration: number) {
  let current: Toast | null = null;
  let sequence = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((listener) => listener());
  const clearTimer = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  return {
    show(toast: Omit<Toast, "id">) {
      clearTimer();
      current = { ...toast, id: ++sequence };
      timer = setTimeout(() => {
        current = null;
        timer = null;
        emit();
      }, duration);
      emit();
    },
    dismiss() {
      clearTimer();
      current = null;
      emit();
    },
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
