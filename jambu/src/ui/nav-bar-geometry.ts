// Geometria da navbar. Figma "Jambu / Navbar / iOS" (376 × 56, itens de 72, pílula 84 × 52) e
// "Jambu / Navbar / Android" ("largura 344 para caber em 360dp com 8 de margem; itens em FILL").
// A largura acompanha a tela; as funções 'worklet' rodam no gesto, na UI thread.

const slots = 5;
const maxWidth = 376;
const margin = 8;
/** Pílula 84 para itens de 72 (iOS) = 76,8 para itens de 65,8 (Android): mesma proporção. */
const pillRatio = 84 / 72;

export type NavBarLayout = {
  width: number;
  height: number;
  padding: number;
  itemWidth: number;
  pillWidth: number;
  pillHeight: number;
};

export function navBarLayout(screenWidth: number, platform: string): NavBarLayout {
  const android = platform === "android";
  const width = Math.min(maxWidth, screenWidth - margin * 2);
  const padding = android ? 7.5 : 8;
  const itemWidth = (width - padding * 2) / slots;
  return {
    width,
    height: android ? 52 : 56,
    padding,
    itemWidth,
    pillWidth: itemWidth * pillRatio,
    pillHeight: android ? 48 : 52,
  };
}

/** Slot do Avaliar: abre um modal, não é aba — o arraste passa por ele. */
export const reviewSlot = 2;
export const slotCount = slots;

/** Centro do slot `slot`, medido da borda esquerda da navbar. */
export function slotCenter(slot: number, layout: NavBarLayout): number {
  "worklet";
  return layout.padding + slot * layout.itemWidth + layout.itemWidth / 2;
}

/**
 * Aba sob o dedo durante o arraste da pílula. `x` vem da borda esquerda da navbar.
 * Fora das bordas, fica na aba da ponta; sobre o Avaliar, vai para a aba mais próxima.
 */
export function tabAt(x: number, layout: NavBarLayout): number {
  "worklet";
  const raw = Math.floor((x - layout.padding) / layout.itemWidth);
  const slot = Math.min(slots - 1, Math.max(0, raw));
  if (slot !== reviewSlot) return slot;
  return x < slotCenter(reviewSlot, layout) ? reviewSlot - 1 : reviewSlot + 1;
}
