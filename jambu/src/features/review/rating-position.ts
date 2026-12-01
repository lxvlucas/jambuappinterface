/**
 * Nota pela posição do dedo nas estrelas, usando a geometria real do controle: estrelas de `size`
 * a cada `step` (as caixas se sobrepõem). Cada estrela manda numa faixa de `step` centrada nela —
 * não em quintos da largura, que faziam a borda direita da 4ª cair na 5ª.
 * - "tap": a estrela tocada (1–5)
 * - "drag": de meia em meia, de 0,5 a 5
 */
export function starRating(x: number, size: number, step: number, mode: "tap" | "drag"): number {
  "worklet";
  if (!Number.isFinite(x) || step <= 0) return mode === "tap" ? 1 : 0.5;
  const position = (x - (size - step) / 2) / step;
  if (mode === "tap") return Math.min(5, Math.max(1, Math.ceil(position)));
  return Math.min(5, Math.max(0.5, Math.round(position * 2) / 2));
}

/**
 * Nota depois de tocar na estrela `star` (1–5) com a nota `current`: a nota inteira da estrela;
 * tocando de novo na mesma, tira meia, depois mais meia (4 → 3,5 → 3) e recomeça. Nunca 0.
 */
export function tapRating(current: number, star: number): number {
  "worklet";
  if (current === star) return star - 0.5;
  if (current === star - 0.5 && star - 1 >= 0.5) return star - 1;
  return star;
}
