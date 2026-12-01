import { listCover, pickerSummary, selectionNumber, toggleSelection, validateListForm, type PickItem } from "@/domain/lists";

const meal = (id: string): PickItem => ({ kind: "meal", id });
const place = (id: string): PickItem => ({ kind: "restaurant", id });

describe("seleção de itens da lista", () => {
  it("numera na ordem do toque, misturando meals e restaurantes", () => {
    let selection: PickItem[] = [];
    selection = toggleSelection(selection, meal("m1"));
    selection = toggleSelection(selection, place("r1"));
    selection = toggleSelection(selection, meal("m2"));
    expect(selectionNumber(selection, meal("m1"))).toBe(1);
    expect(selectionNumber(selection, place("r1"))).toBe(2);
    expect(selectionNumber(selection, meal("m2"))).toBe(3);
    expect(selectionNumber(selection, meal("m9"))).toBeNull();
  });

  it("tocar de novo tira o item e renumera os seguintes", () => {
    const selection = toggleSelection([meal("m1"), meal("m2"), meal("m3")], meal("m1"));
    expect(selectionNumber(selection, meal("m2"))).toBe(1);
    expect(selectionNumber(selection, meal("m3"))).toBe(2);
  });

  it("meal e restaurante com o mesmo id são itens diferentes", () => {
    const selection = toggleSelection([meal("x")], place("x"));
    expect(selection).toHaveLength(2);
  });
});

describe("capa da lista", () => {
  it("a foto escolhida vence tudo", () => {
    expect(listCover({ photo: "capa.jpg", meals: ["a", "b", "c", "d"], restaurants: ["r"] })).toEqual({ kind: "photo", url: "capa.jpg" });
  });

  it("sem foto, a capa é a primeira meal", () => {
    expect(listCover({ photo: null, meals: ["a", "b", "c"], restaurants: ["r"] })).toEqual({ kind: "photo", url: "a" });
  });

  it("a partir de 4 meals vira grade com as 4 primeiras", () => {
    expect(listCover({ photo: null, meals: ["a", "b", "c", "d", "e"], restaurants: [] })).toEqual({
      kind: "grid",
      urls: ["a", "b", "c", "d"],
    });
  });

  it("restaurantes não contam para a grade; só com restaurantes, vale o primeiro", () => {
    expect(listCover({ photo: null, meals: [], restaurants: ["r1", "r2", "r3", "r4"] })).toEqual({ kind: "photo", url: "r1" });
  });

  it("lista sem fotos fica vazia", () => {
    expect(listCover({ photo: null, meals: [], restaurants: [] })).toEqual({ kind: "empty" });
  });
});

describe("barra de seleção", () => {
  const create = { mode: "create" as const, photo: false };

  it("conta e explica a capa ao criar", () => {
    expect(pickerSummary([meal("a")], create)).toEqual({ title: "1 selecionado", hint: "Capa: o primeiro post" });
    expect(pickerSummary([meal("a"), place("r"), meal("b"), meal("c"), meal("d")], create)).toEqual({
      title: "5 selecionados",
      hint: "Capa: grade com os 4 primeiros posts",
    });
  });

  it("3 posts e 1 restaurante ainda não fazem grade", () => {
    expect(pickerSummary([meal("a"), meal("b"), meal("c"), place("r")], create).hint).toBe("Capa: o primeiro post");
  });

  it("com foto escolhida, a capa é a foto; só restaurantes, o primeiro restaurante", () => {
    expect(pickerSummary([meal("a")], { mode: "create", photo: true }).hint).toBe("Capa: sua foto");
    expect(pickerSummary([place("r")], create).hint).toBe("Capa: o primeiro restaurante");
  });

  it("sem nada escolhido ainda dá para criar a lista vazia", () => {
    expect(pickerSummary([], create)).toEqual({ title: "Nenhum selecionado", hint: "Dá para adicionar depois" });
  });

  it("ao adicionar, os itens entram no fim da lista", () => {
    expect(pickerSummary([meal("a")], { mode: "add", photo: false })).toEqual({ title: "1 selecionado", hint: "Entra no fim da lista" });
    expect(pickerSummary([meal("a"), place("r")], { mode: "add", photo: false }).hint).toBe("Entram no fim da lista");
    expect(pickerSummary([], { mode: "add", photo: false }).hint).toBe("Escolha o que entra na lista");
  });
});

describe("formulário da nova lista", () => {
  it("o nome é obrigatório (espaços não contam)", () => {
    expect(validateListForm({ title: "   ", description: "" })).toBe("Dê um nome à lista.");
  });

  it("respeita 40 caracteres no nome e 150 na descrição", () => {
    expect(validateListForm({ title: "a".repeat(40), description: "b".repeat(150) })).toBeNull();
    expect(validateListForm({ title: "a".repeat(41), description: "" })).toBe("O nome tem até 40 caracteres.");
    expect(validateListForm({ title: "Brunch", description: "b".repeat(151) })).toBe("A descrição tem até 150 caracteres.");
  });
});
