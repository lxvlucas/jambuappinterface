import { starRating, tapRating } from "@/features/review/rating-position";

// Estrelas de 50 a cada 40 (como no controle: caixas maiores que o passo, se sobrepõem). Cada
// estrela "manda" numa faixa de 40 centrada nela: 1ª [5, 45], 2ª [45, 85] … 5ª [165, 205].
const size = 50;
const step = 40;

describe("starRating · toque", () => {
  it("escolhe a estrela pela faixa dela, não por quintos da largura", () => {
    expect(starRating(150, size, step, "tap")).toBe(4);
    // A borda direita da 4ª estrela (o caso que virava 5).
    expect(starRating(160, size, step, "tap")).toBe(4);
    expect(starRating(170, size, step, "tap")).toBe(5);
  });

  it.each([
    [25, 1],
    [65, 2],
    [105, 3],
    [145, 4],
    [185, 5],
  ])("no centro da estrela (x = %s) dá %s", (x, star) => {
    expect(starRating(x, size, step, "tap")).toBe(star);
  });

  it("antes da primeira e depois da última, fica nas pontas (1 e 5)", () => {
    expect(starRating(-20, size, step, "tap")).toBe(1);
    expect(starRating(0, size, step, "tap")).toBe(1);
    expect(starRating(400, size, step, "tap")).toBe(5);
  });
});

describe("starRating · estrelas separadas (o controle real: 37 a cada 43)", () => {
  // Estrela i (0–4) desenhada em [43·i, 43·i + 37]; o vão de 6 é dividido entre as vizinhas.
  it.each([
    [18.5, 1],
    [104.5, 3],
    [129 + 37, 4], // borda direita da 4ª estrela
    [129 + 37 + 3.1, 5], // passou do meio do vão entre a 4ª e a 5ª
  ])("x = %s → estrela %s", (x, star) => {
    expect(starRating(x, 37, 43, "tap")).toBe(star);
  });
});

describe("starRating · arrasto", () => {
  it("anda de meia em meia pela posição real das estrelas", () => {
    expect(starRating(105, size, step, "drag")).toBe(2.5); // metade da 3ª
    expect(starRating(125, size, step, "drag")).toBe(3); // fim da 3ª
    expect(starRating(205, size, step, "drag")).toBe(5);
  });

  it("nunca abaixo de meia estrela nem acima de 5", () => {
    expect(starRating(0, size, step, "drag")).toBe(0.5);
    expect(starRating(500, size, step, "drag")).toBe(5);
  });

  it("valor inválido cai em meia estrela", () => {
    expect(starRating(Number.NaN, size, step, "drag")).toBe(0.5);
  });
});

// Toque repetido na mesma estrela desce de meia em meia: 4 → 3,5 → 3 → (de novo) 4.
// Nunca existe prato com 0 estrelas: o mínimo é meia.
describe("tapRating", () => {
  it("tocar numa estrela escolhe a nota inteira dela", () => {
    expect(tapRating(0, 4)).toBe(4);
    expect(tapRating(2.5, 4)).toBe(4);
    expect(tapRating(5, 4)).toBe(4);
  });

  it("tocar de novo na mesma estrela tira meia; de novo, mais meia", () => {
    expect(tapRating(4, 4)).toBe(3.5);
    expect(tapRating(3.5, 4)).toBe(3);
  });

  it("depois do ciclo, volta para a nota inteira", () => {
    expect(tapRating(3, 4)).toBe(4);
  });

  it("na primeira estrela: 1 → 0,5 → 1 (0 não existe)", () => {
    expect(tapRating(0, 1)).toBe(1);
    expect(tapRating(1, 1)).toBe(0.5);
    expect(tapRating(0.5, 1)).toBe(1);
  });

  it("na quinta: 5 → 4,5 → 4 → 5", () => {
    expect(tapRating(5, 5)).toBe(4.5);
    expect(tapRating(4.5, 5)).toBe(4);
    expect(tapRating(4, 5)).toBe(5);
  });
});
