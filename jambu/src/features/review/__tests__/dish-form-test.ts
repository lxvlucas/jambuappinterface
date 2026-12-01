import { applyDishForm, validateDishForm } from "@/features/review/dish-form";
import type { Dish } from "@/domain/jambu";

// Criar/editar prato (Figma "Criar prato · iOS · validação"): nome e nota obrigatórios.
describe("validateDishForm", () => {
  it("nome e nota válidos: sem erros", () => {
    expect(validateDishForm({ name: "Hambúrguer de SP", rating: 4.5 })).toEqual({});
  });

  it("sem nome e sem nota: as duas mensagens do Figma", () => {
    expect(validateDishForm({ name: "", rating: 0 })).toEqual({
      name: "Dê um nome ao prato",
      rating: "escolha uma nota",
    });
  });

  it("nome só com espaços conta como vazio", () => {
    expect(validateDishForm({ name: "   ", rating: 3 }).name).toBe("Dê um nome ao prato");
  });

  it("nome até 150 caracteres (limite da API), contados depois de aparar", () => {
    expect(validateDishForm({ name: ` ${"a".repeat(150)} `, rating: 3 })).toEqual({});
    expect(validateDishForm({ name: "a".repeat(151), rating: 3 }).name).toBe("Use até 150 caracteres.");
  });

  it.each([0.5, 1, 2.5, 5])("aceita a nota %s (meia em meia)", (rating) => {
    expect(validateDishForm({ name: "Prato", rating }).rating).toBeUndefined();
  });

  it.each([0, 0.3, 3.7, 5.5, NaN])("recusa a nota %s", (rating) => {
    expect(validateDishForm({ name: "Prato", rating }).rating).toBe("escolha uma nota");
  });
});

describe("applyDishForm", () => {
  const dish: Dish = { id: "d1", name: "", imageUrl: "file:///foto.jpg", price: null, rating: 0 };

  it("grava nome aparado e nota, mantendo id e foto", () => {
    expect(applyDishForm(dish, { name: "  Peixe da casa ", rating: 4 })).toEqual({
      ...dish,
      name: "Peixe da casa",
      rating: 4,
    });
  });
});
