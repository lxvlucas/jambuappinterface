/** Modos de flash do CameraView (expo-camera). */
export type Flash = "off" | "auto" | "on";

const cycle: Record<Flash, { next: Flash; label: string }> = {
  off: { next: "auto", label: "Flash desligado" },
  auto: { next: "on", label: "Flash automático" },
  on: { next: "off", label: "Flash ligado" },
};

/** Estado atual (rótulo para o leitor de tela) e o modo do próximo toque: desligado → auto → ligado. */
export function flashInfo(mode: Flash): { next: Flash; label: string } {
  return cycle[mode];
}
