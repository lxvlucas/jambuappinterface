import { moveOf, orderForDrag, slotLeft } from "@/features/review/reorder";

// Fileira de "Sua avaliação": cards de larguras diferentes (pela foto), vão de 12.
const widths = { a: 100, b: 200, c: 100 };
const gap = 10;

describe("slotLeft", () => {
  it("posição de cada card na ordem atual (larguras somadas + vãos)", () => {
    expect(slotLeft(["a", "b", "c"], "a", widths, gap)).toBe(0);
    expect(slotLeft(["a", "b", "c"], "b", widths, gap)).toBe(110);
    expect(slotLeft(["a", "b", "c"], "c", widths, gap)).toBe(320);
  });

  it("muda quando a ordem muda", () => {
    expect(slotLeft(["b", "a", "c"], "a", widths, gap)).toBe(210);
  });
});

describe("orderForDrag", () => {
  it("parado no lugar: mesma ordem (mesmo array, sem re-render à toa)", () => {
    const order = ["a", "b", "c"];
    expect(orderForDrag(order, "a", 50, widths, gap)).toBe(order);
  });

  it("passou do centro do vizinho: troca de lugar com ele", () => {
    // Sem o "a", os outros ficam b [0, 200] (centro 100) e c [210, 310] (centro 260).
    expect(orderForDrag(["a", "b", "c"], "a", 150, widths, gap)).toEqual(["b", "a", "c"]);
  });

  it("passou do centro de mais de um: vai para depois deles", () => {
    expect(orderForDrag(["a", "b", "c"], "a", 270, widths, gap)).toEqual(["b", "c", "a"]);
  });

  it("arrastando para trás", () => {
    expect(orderForDrag(["a", "b", "c"], "c", 20, widths, gap)).toEqual(["c", "a", "b"]);
  });

  it("para além das pontas, fica na primeira ou na última posição", () => {
    expect(orderForDrag(["a", "b", "c"], "b", -500, widths, gap)).toEqual(["b", "a", "c"]);
    expect(orderForDrag(["a", "b", "c"], "b", 5000, widths, gap)).toEqual(["a", "c", "b"]);
  });
});

describe("moveOf", () => {
  it("de onde para onde o prato foi (vira a ação move do rascunho)", () => {
    expect(moveOf(["a", "b", "c"], ["b", "c", "a"], "a")).toEqual({ from: 0, to: 2 });
  });

  it("não saiu do lugar: null", () => {
    expect(moveOf(["a", "b", "c"], ["a", "b", "c"], "b")).toBeNull();
  });
});
