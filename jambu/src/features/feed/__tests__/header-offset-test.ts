import { headerOffset } from "@/features/feed/header-offset";

const height = 54; // 2 + 44 + 8: título com sino e o respiro até a lista

describe("headerOffset", () => {
  it("descendo o feed, o cabeçalho sobe junto com o dedo", () => {
    expect(headerOffset(0, 10, 300, height)).toBe(10);
  });

  it("nunca esconde mais que a própria altura", () => {
    expect(headerOffset(40, 30, 300, height)).toBe(54);
  });

  it("subindo um pouco, ele volta na hora, sem passar do lugar", () => {
    expect(headerOffset(54, -10, 300, height)).toBe(44);
    expect(headerOffset(5, -20, 300, height)).toBe(0);
  });

  it("perto do topo, esconde no máximo o quanto a lista rolou (não abre buraco)", () => {
    expect(headerOffset(54, -5, 20, height)).toBe(20);
  });

  it("no topo e no quique do iOS (scroll negativo), aparece inteiro", () => {
    expect(headerOffset(30, -40, 0, height)).toBe(0);
    expect(headerOffset(30, -10, -25, height)).toBe(0);
  });
});
