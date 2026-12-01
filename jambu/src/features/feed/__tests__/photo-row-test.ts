import { photoRow } from "@/features/feed/photo-row";

const width = 309; // largura útil do card no iPhone de 393 pt (Figma)
const gap = 6;
// Proporção = altura ÷ largura.
const r34 = 4 / 3;
const r43 = 3 / 4;
const r169 = 9 / 16;
const r916 = 16 / 9;
const r11 = 1;

describe("photoRow · 1 prato", () => {
  it("largura toda, altura pela proporção da foto", () => {
    const row = photoRow([1.301], width);
    expect(row.tiles).toHaveLength(1);
    expect(row.tiles[0]!.width).toBe(309);
    expect(row.height).toBeCloseTo(402, 0); // Modern Mamma
    expect(row.scrolls).toBe(false);
  });

  it.each([
    ["16:9 aparece inteira", r169, 309 * (9 / 16)],
    ["4:3 aparece inteira", r43, 309 * 0.75],
    ["1:1 aparece inteira", r11, 309],
    ["3:4 aparece inteira", r34, 412],
    ["9:16 para no 3:4 (corte central)", r916, 412],
    ["proporção desconhecida usa 3:4", null, 412],
  ])("%s", (_case, aspect, height) => {
    expect(photoRow([aspect], width).height).toBeCloseTo(height, 5);
  });
});

describe("photoRow · 2 pratos (fileira justificada, como no X)", () => {
  const total = (row: ReturnType<typeof photoRow>) => row.tiles.reduce((sum, tile) => sum + tile.width, 0) + gap;

  it("dois 3:4: metades iguais na proporção 3:4", () => {
    const row = photoRow([r34, r34], width);
    expect(row.tiles[0]!.width).toBeCloseTo(151.5);
    expect(row.tiles[1]!.width).toBeCloseTo(151.5);
    expect(row.height).toBeCloseTo(202);
    expect(row.scrolls).toBe(false);
  });

  it("3:4 + 9:16: mesma altura, cada um com a largura do seu formato, preenchendo a linha", () => {
    const row = photoRow([r34, r916], width);
    expect(total(row)).toBeCloseTo(width);
    expect(row.tiles[0]!.height).toBeCloseTo(row.tiles[1]!.height);
    // 3:4 mais largo que 9:16 na mesma altura
    expect(row.tiles[0]!.width / row.tiles[1]!.width).toBeCloseTo((3 / 4) / (9 / 16));
  });

  it("16:9 + 3:4: a paisagem fica bem mais larga", () => {
    const row = photoRow([r169, r34], width);
    expect(total(row)).toBeCloseTo(width);
    expect(row.tiles[0]!.width).toBeGreaterThan(row.tiles[1]!.width * 2);
  });

  it("duas paisagens não viram uma tira fina: altura mínima de metade da largura", () => {
    const row = photoRow([r169, r169], width);
    expect(row.height).toBeCloseTo(width / 2);
    expect(total(row)).toBeCloseTo(width);
  });

  it("duas 9:16 aparecem inteiras (o formato mais alto aceito dá 87% da largura)", () => {
    const row = photoRow([r916, r916], width);
    expect(row.height).toBeCloseTo((width - gap) / (2 * (9 / 16)));
  });

  it("formato além de 9:16 (panorâmica vertical) é tratado como 9:16", () => {
    expect(photoRow([4, 4], width).height).toBeCloseTo(photoRow([r916, r916], width).height);
  });
});

describe("photoRow · 3 ou mais (fileira que rola)", () => {
  it("mesma altura; cada largura pelo formato", () => {
    const row = photoRow([r34, r916, r11], width);
    const height = (width - gap) / 1.5;
    expect(row.height).toBeCloseTo(height);
    expect(row.tiles.map((tile) => tile.width)).toEqual([
      expect.closeTo(height * 0.75),
      expect.closeTo(height * (9 / 16)),
      expect.closeTo(height),
    ]);
    expect(row.scrolls).toBe(true);
  });

  it("uma 16:9 nunca passa da largura visível", () => {
    const row = photoRow([r169, r34, r34], width);
    expect(row.tiles[0]!.width).toBe(width);
  });

  it("altura da fileira configurável (o post usa fotos maiores)", () => {
    const row = photoRow([r34, r34, r34], 361, { scrollHeight: 340 });
    expect(row.height).toBe(340);
    expect(row.tiles[0]!.width).toBeCloseTo(255);
  });

  it("fotos sem tamanho conhecido entram como 3:4", () => {
    const row = photoRow([null, null, null], width);
    expect(row.tiles[0]!.width).toBeCloseTo(((width - gap) / 1.5) * 0.75);
  });
});
