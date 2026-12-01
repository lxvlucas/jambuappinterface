import { rollDigits } from "@/ui/reactions/roll-digits";

// motion.md "Contador de curtidas": cada dígito que muda rola (subir: desce; descer: sobe),
// começando em 100 ms, 70 ms a mais por casa da direita para a esquerda. O resto fica parado.
describe("rollDigits", () => {
  it("12 → 13: só a unidade rola para baixo, aos 100 ms; a dezena fica parada", () => {
    expect(rollDigits(12, 13)).toEqual([
      { place: 1, from: "1", to: "1", direction: null, delay: 0 },
      { place: 0, from: "2", to: "3", direction: "down", delay: 100 },
    ]);
  });

  it("19 → 20: o 9 desce primeiro (100 ms), depois o 1 (170 ms)", () => {
    expect(rollDigits(19, 20)).toEqual([
      { place: 1, from: "1", to: "2", direction: "down", delay: 170 },
      { place: 0, from: "9", to: "0", direction: "down", delay: 100 },
    ]);
  });

  it("descurtir faz o inverso: 20 → 19 sobe", () => {
    expect(rollDigits(20, 19).map((column) => column.direction)).toEqual(["up", "up"]);
  });

  it("ganhou uma casa: 9 → 10 (a dezena nasce rolando)", () => {
    expect(rollDigits(9, 10)).toEqual([
      { place: 1, from: null, to: "1", direction: "down", delay: 170 },
      { place: 0, from: "9", to: "0", direction: "down", delay: 100 },
    ]);
  });

  it("perdeu uma casa: 10 → 9 (a dezena sai rolando)", () => {
    expect(rollDigits(10, 9)).toEqual([
      { place: 1, from: "1", to: null, direction: "up", delay: 170 },
      { place: 0, from: "0", to: "9", direction: "up", delay: 100 },
    ]);
  });

  it("sem mudança: tudo parado", () => {
    expect(rollDigits(7, 7)).toEqual([{ place: 0, from: "7", to: "7", direction: null, delay: 0 }]);
  });

  it("99 → 100: três casas, atrasos 100, 170, 240 da direita para a esquerda", () => {
    expect(rollDigits(99, 100).map((column) => column.delay)).toEqual([240, 170, 100]);
  });
});
