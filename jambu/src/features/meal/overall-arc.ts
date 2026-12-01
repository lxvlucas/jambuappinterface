/**
 * Fração preenchida do arco de 270° do medidor Overall (Figma "Meal / Overall"): nota ÷ 5.
 * Sem média, vazio. Nota fora de 0,5–5 é limitada, como no resto do app.
 */
export function overallArc(rating: number | null): number {
  if (rating === null || !Number.isFinite(rating)) return 0;
  return Math.min(5, Math.max(0.5, rating)) / 5;
}
