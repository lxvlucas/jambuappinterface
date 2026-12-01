// Regras dos gestos do visualizador (motion.md). 'worklet': rodam no fim do gesto, na UI thread.

/** Velocidade (pt/s) a partir da qual um arraste conta como flick. */
export const flickVelocity = 500;

/** Fração do excesso que ainda acompanha o dedo além de um limite. */
const resistance = 0.35;

/**
 * Borda macia (rubber-banding): dentro de [min, max] o valor passa direto; além, só uma fração
 * do excesso acompanha o dedo — "responde, mas não há mais nada ali" — e, ao soltar, um spring
 * leva de volta ao limite. Usado na escala da pinça (1× a 4×).
 */
export function rubberBand(value: number, min: number, max: number): number {
  "worklet";
  if (value < min) return min - (min - value) * resistance;
  if (value > max) return max + (value - max) * resistance;
  return value;
}

/**
 * Fechar o visualizador ao soltar o arraste vertical: desceu ¼ da tela ou foi um flick para
 * baixo. Para cima nunca fecha (nem o "flick" de um dedo que ainda está acima do ponto inicial).
 */
export function shouldDismiss(translationY: number, velocityY: number, height: number): boolean {
  "worklet";
  if (translationY <= 0) return false;
  return translationY > height / 4 || velocityY > flickVelocity;
}

/**
 * Foto em que o visualizador assenta ao soltar o arraste lateral: passa de foto se arrastou mais
 * da metade da largura ou com um flick (vale o sentido do flick); nunca sai das pontas.
 */
export function settlePage(
  current: number,
  translationX: number,
  velocityX: number,
  width: number,
  count: number,
): number {
  "worklet";
  let direction = 0;
  if (Math.abs(velocityX) > flickVelocity) direction = velocityX < 0 ? 1 : -1;
  else if (Math.abs(translationX) > width / 2) direction = translationX < 0 ? 1 : -1;
  return Math.min(count - 1, Math.max(0, current + direction));
}
