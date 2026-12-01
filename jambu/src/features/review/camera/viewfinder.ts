// Figma "A · Câmera": visor 48 abaixo da área segura de cima; disparo de 72 a 30 do visor;
// abaixo do disparo, a área segura de baixo + 16.
const belowSafeTop = 48;
const shutterGap = 30;
export const shutterSize = 72;
const shutterBottomGap = 16;

type Screen = { width: number; height: number; top: number; bottom: number };
export type Viewfinder = { top: number; left: number; width: number; height: number; shutterTop: number };

/**
 * Visor 3:4 (a proporção da foto do sensor em retrato): ocupa a largura toda quando cabe; em tela
 * baixa, encolhe pela altura e centraliza, sem deixar o disparo invadir a área segura.
 */
export function viewfinder({ width, height, top, bottom }: Screen): Viewfinder {
  const visorTop = top + belowSafeTop;
  const reserved = shutterGap + shutterSize + bottom + shutterBottomGap;
  const fullHeight = (width * 4) / 3;
  const visorHeight = Math.min(fullHeight, height - visorTop - reserved);
  const visorWidth = (visorHeight * 3) / 4;
  return {
    top: visorTop,
    left: (width - visorWidth) / 2,
    width: visorWidth,
    height: visorHeight,
    shutterTop: visorTop + visorHeight + shutterGap,
  };
}
