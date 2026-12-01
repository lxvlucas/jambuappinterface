// Tokens de movimento (docs/motion.md, quadro "Motion · especificação" no Figma).
// Só números: as curvas viram Easing do Reanimated em ./easing.ts, perto de quem anima.
export const motion = {
  press: 120,
  pressRelease: 160,
  fast: 200,
  enter: 320,
  sheet: 420,
  sheetClose: 280,
  stagger: 35,
  enterDistance: 8,
  enterDistanceInSheet: 6,
  pressScale: 0.97,
} as const;

export const curves = {
  out: [0.23, 1, 0.32, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

/** No máximo 8 itens escalonados (índices 0–7); do 8º em diante entram junto com o último. */
const maxStaggered = 8;

export function staggerDelay(index: number): number {
  return Math.min(index, maxStaggered - 1) * motion.stagger;
}
