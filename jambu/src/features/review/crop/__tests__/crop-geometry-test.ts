import { cropAction, fitRect, moveCrop, presetRect, resizeCrop } from "@/features/review/crop/crop-geometry";

// O retângulo de corte vive em pixels da imagem; a tela só desenha (fitRect).
describe("presetRect · proporção pronta: o maior retângulo centralizado", () => {
  it("1:1 numa foto 4:3 deitada (4000 × 3000)", () => {
    expect(presetRect(1, 4000, 3000)).toEqual({ x: 500, y: 0, width: 3000, height: 3000 });
  });

  it("3:4 numa foto deitada: altura toda, largura 3/4 dela", () => {
    expect(presetRect(3 / 4, 4000, 3000)).toEqual({ x: 875, y: 0, width: 2250, height: 3000 });
  });

  it("9:16 numa foto 9:16: a foto inteira", () => {
    expect(presetRect(9 / 16, 1080, 1920)).toEqual({ x: 0, y: 0, width: 1080, height: 1920 });
  });

  it("3:4 numa foto 9:16 em pé: largura toda, altura 4/3 dela", () => {
    expect(presetRect(3 / 4, 1080, 1920)).toEqual({ x: 0, y: 240, width: 1080, height: 1440 });
  });

  it("livre (null): a foto inteira", () => {
    expect(presetRect(null, 4000, 3000)).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
  });
});

describe("fitRect · onde a foto aparece inteira na área (contain)", () => {
  it("foto deitada numa área quadrada: largura toda, centralizada na vertical", () => {
    expect(fitRect(4000, 3000, 400, 400)).toEqual({ x: 0, y: 50, width: 400, height: 300, scale: 0.1 });
  });

  it("foto em pé numa área larga: altura toda, centralizada na horizontal", () => {
    expect(fitRect(1080, 1920, 400, 480)).toEqual({ x: 65, y: 0, width: 270, height: 480, scale: 0.25 });
  });
});

describe("moveCrop · arrastar o retângulo", () => {
  const rect = { x: 100, y: 100, width: 1000, height: 1000 };

  it("anda junto com o dedo", () => {
    expect(moveCrop(rect, 50, -30, 4000, 3000)).toEqual({ x: 150, y: 70, width: 1000, height: 1000 });
  });

  it("não sai da foto", () => {
    expect(moveCrop(rect, -500, 9000, 4000, 3000)).toEqual({ x: 0, y: 2000, width: 1000, height: 1000 });
  });
});

describe("resizeCrop · arrastar um canto", () => {
  const rect = { x: 1000, y: 1000, width: 2000, height: 1000 };
  const min = 200;

  it("livre: o canto anda, o canto oposto fica parado", () => {
    expect(resizeCrop(rect, "topLeft", 100, 50, null, 4000, 3000, min)).toEqual({
      x: 1100,
      y: 1050,
      width: 1900,
      height: 950,
    });
  });

  it("livre: não passa da borda da foto", () => {
    expect(resizeCrop(rect, "bottomRight", 5000, 5000, null, 4000, 3000, min)).toEqual({
      x: 1000,
      y: 1000,
      width: 3000,
      height: 2000,
    });
  });

  it("livre: não fica menor que o mínimo", () => {
    expect(resizeCrop(rect, "bottomRight", -5000, -5000, null, 4000, 3000, min)).toEqual({
      x: 1000,
      y: 1000,
      width: 200,
      height: 200,
    });
  });

  it("com proporção travada (1:1): continua quadrado", () => {
    const square = { x: 1000, y: 1000, width: 1000, height: 1000 };
    const next = resizeCrop(square, "bottomRight", 300, 100, 1, 4000, 3000, min);
    expect(next.width).toBeCloseTo(next.height);
    expect(next).toMatchObject({ x: 1000, y: 1000, width: 1300 });
  });

  it("com proporção travada: para na borda sem deformar", () => {
    const square = { x: 1000, y: 1000, width: 1000, height: 1000 };
    const next = resizeCrop(square, "bottomRight", 5000, 5000, 1, 4000, 3000, min);
    expect(next).toEqual({ x: 1000, y: 1000, width: 2000, height: 2000 });
  });
});

describe("cropAction · o corte final em pixels inteiros", () => {
  it("arredonda e não passa da foto", () => {
    expect(cropAction({ x: 875.4, y: -0.2, width: 2250.6, height: 3000.7 }, 4000, 3000)).toEqual({
      originX: 875,
      originY: 0,
      width: 2251,
      height: 3000,
    });
  });
});
