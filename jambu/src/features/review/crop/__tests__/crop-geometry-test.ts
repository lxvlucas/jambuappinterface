import { cropAction, finalCrop, fitRect, moveCrop, presetRect, resizeCrop, uploadSize, withinPostRange } from "@/features/review/crop/crop-geometry";

// A API guarda no máximo 1080 × 1440 (post 3:4) e 1080 × 1080 (1:1): mandar maior só gasta rede e a memória do
// servidor (512 MB no Render), que decodifica a foto inteira.
describe("uploadSize · reduz a foto recortada para caber em 1080 × 1440", () => {
  it("3:4 grande (1800 × 2400): 1080 × 1440 exatos, sem quebrar a proporção que a API exige", () => {
    expect(uploadSize(1800, 2400)).toEqual({ width: 1080, height: 1440 });
  });

  it("3:4 de outro tamanho (3000 × 4000): também 1080 × 1440", () => {
    expect(uploadSize(3000, 4000)).toEqual({ width: 1080, height: 1440 });
  });

  it("1:1 (2400 × 2400): 1080 × 1080", () => {
    expect(uploadSize(2400, 2400)).toEqual({ width: 1080, height: 1080 });
  });

  it("alta e estreita (1350 × 2400): a altura manda, 810 × 1440", () => {
    expect(uploadSize(1350, 2400)).toEqual({ width: 810, height: 1440 });
  });

  it("já cabe (900 × 1200): null, não reduz nem aumenta", () => {
    expect(uploadSize(900, 1200)).toBeNull();
    expect(uploadSize(1080, 1440)).toBeNull();
  });
});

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

// A API confere a proporção ao pixel (largura × 4 == altura × 3; 1:1 igual) e a largura entre 600 e 1080. Arredondar
// largura e altura separadas errava por 1 px em fotos pequenas (400 dados_invalidos na foto de perfil).
describe("finalCrop · corte e tamanho finais exatos para a API", () => {
  const ratio = (w: number, h: number) => w / h;

  it("3:4 com 1 px sobrando no arredondamento: corta em 3:4 exato e reduz para 1080 × 1440", () => {
    const { crop, resize } = finalCrop({ x: 10, y: 10, width: 1123.4, height: 1497.9 }, 4000, 3000, 3 / 4);
    expect(crop.width * 4).toBe(crop.height * 3);
    expect(crop).toMatchObject({ originX: 10, originY: 10 });
    expect(resize).toEqual({ width: 1080, height: 1440 });
  });

  it("3:4 que já cabe (900 × 1200,9): corta 900 × 1200 e não redimensiona", () => {
    const { crop, resize } = finalCrop({ x: 0, y: 0, width: 900.6, height: 1200.9 }, 2000, 2000, 3 / 4);
    expect(crop).toMatchObject({ width: 900, height: 1200 });
    expect(resize).toBeNull();
  });

  it("1:1 de 801 × 800: corta 800 × 800", () => {
    const { crop, resize } = finalCrop({ x: 0, y: 0, width: 801, height: 800 }, 1000, 1000, 1);
    expect(crop).toMatchObject({ width: 800, height: 800 });
    expect(resize).toBeNull();
  });

  it("1:1 grande: reduz para 1080 × 1080", () => {
    const { crop, resize } = finalCrop({ x: 0, y: 0, width: 2000.7, height: 2000.2 }, 3000, 3000, 1);
    expect(ratio(crop.width, crop.height)).toBe(1);
    expect(resize).toEqual({ width: 1080, height: 1080 });
  });

  it("1:1 pequeno (450 × 450): amplia para o mínimo da API, 600 × 600", () => {
    expect(finalCrop({ x: 0, y: 0, width: 450, height: 450 }, 450, 450, 1).resize).toEqual({ width: 600, height: 600 });
  });

  it("3:4 pequeno (300 × 400): amplia para 600 × 800", () => {
    expect(finalCrop({ x: 0, y: 0, width: 300, height: 400 }, 300, 400, 3 / 4).resize).toEqual({ width: 600, height: 800 });
  });

  it("nunca sai da foto: o corte exato só encolhe", () => {
    const { crop } = finalCrop({ x: 299.6, y: 0, width: 300.7, height: 401 }, 600, 400, 3 / 4);
    expect(crop.originX + crop.width).toBeLessThanOrEqual(600);
    expect(crop.originY + crop.height).toBeLessThanOrEqual(400);
    expect(crop.width * 4).toBe(crop.height * 3);
  });

  it("9:16 grande: cabe em 1080 × 1440 (810 × 1440)", () => {
    const rect = { x: 0, y: 0, width: 1350.4, height: 2400.2 };
    expect(finalCrop(rect, 3000, 3000, 9 / 16)).toEqual({ crop: cropAction(rect, 3000, 3000), resize: { width: 810, height: 1440 } });
  });

  // 06/12: o post aceita qualquer proporção de 9:16 a 16:9 (lado menor ≥ 600, cabendo em 1080 × 1440).
  it("livre 4:3 deitada grande: reduz para caber (1080 × 810)", () => {
    expect(finalCrop({ x: 0, y: 0, width: 4000, height: 3000 }, 4000, 3000, null).resize).toEqual({ width: 1080, height: 810 });
  });

  it("livre pequena (500 × 400): amplia até o lado menor ter 600 (750 × 600)", () => {
    expect(finalCrop({ x: 0, y: 0, width: 500, height: 400 }, 500, 400, null).resize).toEqual({ width: 750, height: 600 });
  });

  it("livre que já cabe (900 × 700): não redimensiona", () => {
    expect(finalCrop({ x: 0, y: 0, width: 900, height: 700 }, 900, 700, null).resize).toBeNull();
  });
});

describe("withinPostRange · a API aceita de 9:16 a 16:9", () => {
  it("dentro: 9:16, 16:9, quadrada, 4:3", () => {
    expect(withinPostRange(900, 1600)).toBe(true);
    expect(withinPostRange(1600, 900)).toBe(true);
    expect(withinPostRange(800, 800)).toBe(true);
    expect(withinPostRange(4000, 3000)).toBe(true);
  });

  it("fora: mais larga que 16:9 ou mais alta que 9:16", () => {
    expect(withinPostRange(2000, 900)).toBe(false);
    expect(withinPostRange(900, 2000)).toBe(false);
  });
});
