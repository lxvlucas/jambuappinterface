export type PhotoTile = { width: number; height: number };
export type PhotoRow = { tiles: PhotoTile[]; height: number; scrolls: boolean };

// Proporções como altura ÷ largura. Aceitamos de 16:9 (paisagem) a 9:16 (retrato alto).
const widest = 9 / 16; // 16:9
const tallest = 16 / 9; // 9:16
const portrait = 4 / 3; // 3:4 — o padrão quando não se sabe o tamanho

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const photoGap = 6; // espaco/6

/** Largura ÷ altura de uma foto (quanto ela "ocupa" de largura por ponto de altura). */
const spread = (aspect: number | null) => 1 / clamp(aspect ?? portrait, widest, tallest);

type Options = {
  /** Altura da fileira que rola (3+ fotos). Padrão: a altura de duas fotos 3:4 lado a lado. */
  scrollHeight?: number;
};

/**
 * Fileira de fotos dos pratos — feed e post — para qualquer formato (3:4, 4:3, 16:9, 9:16, 1:1),
 * no jeito do X:
 * - 1 foto: largura toda; altura pela proporção, de 16:9 a 3:4 (mais alta que 3:4 corta no centro).
 * - 2 fotos: mesma altura, larguras proporcionais preenchendo a linha. Duas paisagens não viram
 *   tira: altura mínima de metade da largura (as fotos recortam um pouco).
 * - 3+: fileira de mesma altura que rola; cada largura pelo formato, nunca maior que a visível.
 * `aspects`: altura ÷ largura de cada foto, ou null quando não se sabe (3:4).
 */
export function photoRow(aspects: readonly (number | null)[], width: number, options: Options = {}): PhotoRow {
  if (aspects.length === 1) {
    const height = width * clamp(aspects[0] ?? portrait, widest, portrait);
    return { tiles: [{ width, height }], height, scrolls: false };
  }
  if (aspects.length === 2) {
    const spreads = aspects.map(spread);
    const sum = spreads[0]! + spreads[1]!;
    const free = width - photoGap;
    const height = Math.max(width / 2, free / sum);
    return {
      tiles: spreads.map((value) => ({ width: (free * value) / sum, height })),
      height,
      scrolls: false,
    };
  }
  const height = options.scrollHeight ?? (width - photoGap) / 1.5;
  const tiles = aspects.map((aspect) => ({ width: Math.min(width, height * spread(aspect)), height }));
  const total = tiles.reduce((sum, tile) => sum + tile.width, 0) + photoGap * (tiles.length - 1);
  return { tiles, height, scrolls: total > width };
}
