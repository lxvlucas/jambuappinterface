export type DigitColumn = {
  /** Casa decimal contada da direita (0 = unidade). */
  place: number;
  /** Dígito antes/depois; null quando a casa não existia/deixou de existir (9 → 10). */
  from: string | null;
  to: string | null;
  /** Subiu o número: rola para baixo. Desceu: para cima. null: casa parada. */
  direction: "down" | "up" | null;
  delay: number;
};

// motion.md: começa aos 100 ms; 70 ms a mais por casa, da direita para a esquerda.
const firstDelay = 100;
const perPlace = 70;

/** Colunas do contador animado, da esquerda para a direita. */
export function rollDigits(from: number, to: number): DigitColumn[] {
  const before = String(from);
  const after = String(to);
  const places = Math.max(before.length, after.length);
  const direction = to > from ? "down" : "up";
  return Array.from({ length: places }, (_, index) => {
    const place = places - 1 - index;
    const old = before[before.length - 1 - place] ?? null;
    const next = after[after.length - 1 - place] ?? null;
    const changed = old !== next;
    return {
      place,
      from: old,
      to: next,
      direction: changed ? direction : null,
      delay: changed ? firstDelay + perPlace * place : 0,
    };
  });
}
