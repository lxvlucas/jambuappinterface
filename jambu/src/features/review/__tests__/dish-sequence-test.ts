import { dishSequence, firstPendingDish } from "@/features/review/dish-sequence";
import type { Dish } from "@/domain/jambu";

// Criar pratos em sequência (Figma "Criar pratos · 1 de 2"): uma tela por foto escolhida.
const dish = (id: string, done: boolean): Dish => ({
  id,
  name: done ? `Prato ${id}` : "",
  imageUrl: `file:///${id}.jpg`,
  price: null,
  rating: done ? 4 : 0,
});

describe("dishSequence", () => {
  it("posição e total na ordem dos pratos ('1 de 2')", () => {
    const dishes = [dish("a", false), dish("b", false)];
    expect(dishSequence(dishes, "a")).toEqual({ position: 1, total: 2, next: "b" });
  });

  it("no último pendente, não há próximo: o botão vira 'Adicionar prato'", () => {
    const dishes = [dish("a", true), dish("b", false)];
    expect(dishSequence(dishes, "b")).toEqual({ position: 2, total: 2, next: null });
  });

  it("o próximo é o primeiro pendente depois deste; pula os já preenchidos", () => {
    const dishes = [dish("a", false), dish("b", true), dish("c", false)];
    expect(dishSequence(dishes, "a").next).toBe("c");
  });

  it("voltou para editar um anterior: o próximo ainda é um pendente (mesmo antes dele)", () => {
    const dishes = [dish("a", false), dish("b", true), dish("c", true)];
    expect(dishSequence(dishes, "c").next).toBe("a");
  });

  it("prato que não está no rascunho: posição 0 e sem próximo", () => {
    expect(dishSequence([dish("a", false)], "x")).toEqual({ position: 0, total: 1, next: "a" });
  });
});

describe("firstPendingDish", () => {
  it("abre o primeiro prato ainda sem nome ou nota (entrada pela galeria ou câmera)", () => {
    expect(firstPendingDish([dish("a", true), dish("b", false), dish("c", false)])).toBe("b");
  });

  it("todos preenchidos (ou nenhum): null", () => {
    expect(firstPendingDish([dish("a", true)])).toBeNull();
    expect(firstPendingDish([])).toBeNull();
  });
});
