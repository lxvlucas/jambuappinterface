const bands = [1, 2, 3, 4, 5] as const;

/** Faixa de cor da nota (tokens `nota/1…5` do Figma). */
export type RatingBand = (typeof bands)[number];

/**
 * Notas de prato vêm de meia em meia estrela; a média da meal é qualquer decimal.
 * A faixa é a da nota inteira mais próxima (,5 sobe): 1 = 0,5–1,49 … 5 = 4,5–5.
 * Valores fora de 0,5–5 são limitados; um valor não numérico cai na faixa 1.
 */
export function ratingBand(rating: number): RatingBand {
  if (!Number.isFinite(rating)) return bands[0];
  const index = Math.min(bands.length - 1, Math.max(0, Math.round(rating) - 1));
  return bands[index];
}
