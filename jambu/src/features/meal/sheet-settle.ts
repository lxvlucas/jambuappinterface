/** Quanto "à frente" a velocidade do dedo leva o sheet (s): um flick conta mais que a posição. */
const projection = 0.2;

/**
 * Onde o sheet de comentários assenta ao soltar o arraste: a parada mais próxima de onde o dedo
 * o levaria (posição + velocidade × 0,2 s). `stops` são as posições do topo do sheet — tela
 * cheia, 74% e fechado. 'worklet': roda no fim do gesto, na UI thread.
 */
export function settleSheet(top: number, velocityY: number, stops: readonly number[]): number {
  "worklet";
  const projected = top + velocityY * projection;
  return stops.reduce((best, stop) => (Math.abs(stop - projected) < Math.abs(best - projected) ? stop : best));
}
