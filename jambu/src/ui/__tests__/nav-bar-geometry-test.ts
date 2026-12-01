import { navBarLayout, tabAt } from "@/ui/nav-bar-geometry";

// Slots da navbar: 0 Início · 1 Explorar · 2 Avaliar (não é aba) · 3 Eatlist · 4 Perfil.
// x é medido a partir da borda esquerda da navbar.

describe("navBarLayout", () => {
  it("iPhone de 393 pt: 376 de largura, itens de 72, pílula de 84 (Figma iOS)", () => {
    expect(navBarLayout(393, "ios")).toMatchObject({
      width: 376,
      height: 56,
      padding: 8,
      itemWidth: 72,
      pillWidth: 84,
      pillHeight: 52,
    });
  });

  it("Android de 360 dp (S24): 344 de largura com 8 de margem, itens dividem o espaço (Figma Android)", () => {
    const layout = navBarLayout(360, "android");
    expect(layout).toMatchObject({ width: 344, height: 52, padding: 7.5, pillHeight: 48 });
    expect(layout.itemWidth).toBeCloseTo(65.8);
    expect(layout.pillWidth).toBeCloseTo(76.8, 0);
  });

  it("tela larga (412 dp) não passa dos 376 do desenho", () => {
    expect(navBarLayout(412, "android").width).toBe(376);
  });
});

describe("tabAt", () => {
  const ios = navBarLayout(393, "ios");

  it.each([
    [44, 0],
    [116, 1],
    [260, 3],
    [332, 4],
  ])("o dedo no centro de uma aba (x = %s) escolhe essa aba (%s)", (x, slot) => {
    expect(tabAt(x, ios)).toBe(slot);
  });

  it.each([
    [-30, 0],
    [3, 0],
    [372, 4],
    [500, 4],
  ])("fora das bordas (x = %s) fica na aba da ponta (%s)", (x, slot) => {
    expect(tabAt(x, ios)).toBe(slot);
  });

  it.each([
    [160, 1],
    [187, 1],
    [189, 3],
    [215, 3],
  ])("sobre o Avaliar (x = %s) pula para a aba mais próxima (%s)", (x, slot) => {
    expect(tabAt(x, ios)).toBe(slot);
  });

  it("no Android estreito, os centros acompanham os itens menores", () => {
    const android = navBarLayout(360, "android");
    expect(tabAt(7.5 + 65.8 * 3.5, android)).toBe(3); // centro do Eatlist
    expect(tabAt(7.5 + 65.8 * 2.4, android)).toBe(1); // lado esquerdo do Avaliar
  });
});
