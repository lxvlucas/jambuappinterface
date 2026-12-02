import { mealPageSchema, mealSchema, problemSchema } from "@/data/api/schemas";

const card = {
  id: "meal-1",
  autor: { id: "user-1", username: "ana", nome: "Ana", avatar: null },
  restaurante: { id: "rest-1", nome: null, bairro: null, categoria: null },
  dishes: [{ id: "dish-1", nome: "Tacacá", nota: 4.5, preco: null, foto: null }],
  notaOverall: 4.5,
  review: null,
  reviewMarks: [],
  choiceDishId: null,
  modalidade: null,
  dataRefeicao: "2026-12-01",
  publicadaEm: "2026-12-01T12:00:00Z",
  editadaEm: null,
  versao: 0,
  curtidas: 0,
  comentarios: 0,
  curtidaPorMim: false,
  salvaPorMim: false,
  seguindoAutor: false,
};

describe("schemas Zod · validação na fronteira", () => {
  it("aceita o card como a API manda, com os nulos", () => {
    expect(mealSchema.safeParse(card).success).toBe(true);
    expect(mealPageSchema.safeParse({ itens: [card], proximoCursor: null }).success).toBe(true);
  });

  it("recusa card sem campo obrigatório ou com tipo errado", () => {
    const { curtidas: _sem, ...semCurtidas } = card;
    expect(mealSchema.safeParse(semCurtidas).success).toBe(false);
    expect(mealSchema.safeParse({ ...card, curtidas: "7" }).success).toBe(false);
    expect(mealSchema.safeParse({ ...card, restaurante: { ...card.restaurante, categoria: "BOTECO" } }).success).toBe(false);
  });

  it("lê o ProblemDetail de erro, com os campos inválidos quando houver", () => {
    const erro = problemSchema.parse({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "Confira os campos informados.",
      codigo: "dados_invalidos",
      campos: [{ campo: "dishes[1].fotoId", mensagem: "must not be null" }],
    });
    expect(erro.campos?.[0]?.campo).toBe("dishes[1].fotoId");
    expect(problemSchema.safeParse({ status: 500, detail: "Erro" }).success).toBe(true);
  });
});
