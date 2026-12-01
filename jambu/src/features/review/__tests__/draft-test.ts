import { canPublish, createDish, draftReducer, emptyDraft, maxDishes, pickSlots, remainingSlots } from "@/features/review/draft";
import type { Dish } from "@/domain/jambu";

// No Jest, o módulo nativo do expo-crypto não existe: o UUID vem do crypto do Node. O teste
// confere que o padrão do createDish passa pelo expo-crypto (o mesmo gerador do app).
jest.mock("expo-crypto", () => ({ randomUUID: () => jest.requireActual<{ randomUUID: () => string }>("crypto").randomUUID() }));

const dish: Dish = {
  id: "test-dish",
  name: "Prato de teste",
  imageUrl: "file:///local-example.jpg",
  rating: 3.5,
  price: null,
};

describe("draftReducer", () => {
  it("remover o prato escolhido retira o selo", () => {
    let draft = draftReducer(emptyDraft, { type: "dish", dish });
    draft = draftReducer(draft, { type: "choice", id: dish.id });
    draft = draftReducer(draft, { type: "remove", id: dish.id });
    expect(draft.choiceDishId).toBeNull();
    expect(draft.dishes).toHaveLength(0);
  });

  it("o selo é livre, único e preservado ao editar outro prato", () => {
    const higher = { ...dish, id: "higher", rating: 5 };
    const lower = { ...dish, id: "lower", rating: 2.5 };
    let draft = draftReducer(emptyDraft, { type: "save-dish", dish: higher, choice: true });
    draft = draftReducer(draft, { type: "save-dish", dish: lower, choice: true });
    expect(draft.choiceDishId).toBe(lower.id);

    draft = draftReducer(draft, {
      type: "save-dish",
      dish: { ...higher, name: "Outro nome" },
      choice: false,
    });
    expect(draft.choiceDishId).toBe(lower.id);

    draft = draftReducer(draft, { type: "save-dish", dish: lower, choice: false });
    expect(draft.choiceDishId).toBeNull();
  });

  it("não altera o estado inicial", () => {
    draftReducer(emptyDraft, { type: "dish", dish });
    expect(emptyDraft.dishes).toHaveLength(0);
  });
});

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("createDish", () => {
  it("nasce vazio, com a foto e um id UUID (a API espera UUID)", () => {
    const created = createDish("file:///foto.jpg", () => "1b4e28ba-2fa1-41d2-883f-0016d3cca427");
    expect(created).toEqual({
      id: "1b4e28ba-2fa1-41d2-883f-0016d3cca427",
      name: "",
      imageUrl: "file:///foto.jpg",
      price: null,
      rating: 0,
    });
  });

  it("por padrão, gera UUIDs v4 diferentes", () => {
    const a = createDish("file:///a.jpg");
    const b = createDish("file:///b.jpg");
    expect(a.id).toMatch(uuid);
    expect(b.id).toMatch(uuid);
    expect(a.id).not.toBe(b.id);
  });
});

describe("fotos escolhidas viram pratos", () => {
  let counter = 0;
  const nextId = () => `id-${counter++}`;
  // Foto sem tamanho conhecido (o caso das fixtures antigas).
  const shots = (...uris: string[]) => uris.map((uri) => ({ uri, width: null, height: null }));

  it("guarda o tamanho da foto no prato (a fileira do feed usa a proporção)", () => {
    const draft = draftReducer(emptyDraft, {
      type: "photos",
      photos: [
        { uri: "ph://paisagem", width: 1920, height: 1080 },
        { uri: "ph://sem-tamanho", width: null, height: null },
        { uri: "ph://zerada", width: 0, height: 0 },
      ],
      makeId: nextId,
    });
    expect(draft.dishes[0]?.photo).toEqual({ width: 1920, height: 1080 });
    expect(draft.dishes[1]?.photo).toBeUndefined();
    expect(draft.dishes[2]?.photo).toBeUndefined();
  });

  it("cada foto vira um prato vazio, na ordem da seleção, depois dos que já existem", () => {
    let draft = draftReducer(emptyDraft, { type: "dish", dish });
    draft = draftReducer(draft, { type: "photos", photos: shots("file:///1.jpg", "file:///2.jpg"), makeId: nextId });
    expect(draft.dishes.map((item) => item.imageUrl)).toEqual([
      dish.imageUrl,
      "file:///1.jpg",
      "file:///2.jpg",
    ]);
    expect(draft.dishes[1]).toMatchObject({ name: "", rating: 0 });
  });

  it("nova escolha troca os pratos ainda vazios (voltou do prato e escolheu de novo)", () => {
    // O seletor do sistema devolve cópias com URI nova a cada vez: comparar URI não basta.
    let draft = draftReducer(emptyDraft, { type: "photos", photos: shots("file:///a1.jpg", "file:///a2.jpg"), makeId: nextId });
    draft = draftReducer(draft, { type: "photos", photos: shots("file:///b1.jpg"), makeId: nextId });
    expect(draft.dishes.map((item) => item.imageUrl)).toEqual(["file:///b1.jpg"]);
  });

  it("pratos já preenchidos ficam; o selo de um prato vazio descartado sai", () => {
    let draft = draftReducer(emptyDraft, { type: "dish", dish });
    draft = draftReducer(draft, { type: "photos", photos: shots("file:///a.jpg"), makeId: () => "vazio" });
    draft = draftReducer(draft, { type: "choice", id: "vazio" });
    draft = draftReducer(draft, { type: "photos", photos: shots("file:///b.jpg"), makeId: nextId });
    expect(draft.dishes.map((item) => item.imageUrl)).toEqual([dish.imageUrl, "file:///b.jpg"]);
    expect(draft.choiceDishId).toBeNull();
  });

  it("pickSlots: vagas para uma nova escolha (pratos vazios serão trocados)", () => {
    const filled = Array.from({ length: 3 }, (_, index) => ({ ...dish, id: `cheio-${index}` }));
    const empty = { ...dish, id: "vazio", name: "", rating: 0 };
    expect(pickSlots({ ...emptyDraft, dishes: [...filled, empty] })).toBe(maxDishes - 3);
    expect(pickSlots(emptyDraft)).toBe(maxDishes);
  });

  it(`não passa de ${maxDishes} pratos: o excesso é ignorado`, () => {
    const urls = Array.from({ length: maxDishes + 2 }, (_, index) => `file:///${index}.jpg`);
    const draft = draftReducer(emptyDraft, { type: "photos", photos: shots(...urls), makeId: nextId });
    expect(draft.dishes).toHaveLength(maxDishes);
    expect(draft.dishes.at(-1)?.imageUrl).toBe(`file:///${maxDishes - 1}.jpg`);
    expect(remainingSlots(draft)).toBe(0);
    expect(remainingSlots(emptyDraft)).toBe(maxDishes);
  });
});

describe("reordenar pratos (alça de arrastar)", () => {
  const three = ["a", "b", "c"].map((id) => ({ ...dish, id }));
  const start = { ...emptyDraft, dishes: three };

  it("move o prato para a nova posição", () => {
    const moved = draftReducer(start, { type: "move", from: 0, to: 2 });
    expect(moved.dishes.map((item) => item.id)).toEqual(["b", "c", "a"]);
    const back = draftReducer(moved, { type: "move", from: 2, to: 0 });
    expect(back.dishes.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("posição fora da lista não muda nada", () => {
    expect(draftReducer(start, { type: "move", from: 0, to: 9 })).toBe(start);
    expect(draftReducer(start, { type: "move", from: -1, to: 1 })).toBe(start);
  });
});

describe("canPublish", () => {
  const ready = {
    restaurantId: "rest-01",
    dishes: [dish],
    review: "O hambúrguer chegou no ponto.",
    choiceDishId: null,
  };

  it("rascunho completo pode compartilhar", () => {
    expect(canPublish(ready)).toEqual({ ok: true });
  });

  it("sem crítica, diz o motivo do botão desabilitado (Figma)", () => {
    expect(canPublish({ ...ready, review: "" })).toEqual({
      ok: false,
      reason: "Escreva a crítica para compartilhar.",
    });
  });

  it("prato ainda sem nome ou nota bloqueia antes da crítica", () => {
    expect(canPublish({ ...ready, review: "", dishes: [{ ...dish, name: "" }] })).toMatchObject({ ok: false });
    expect(canPublish({ ...ready, dishes: [{ ...dish, rating: 0 }] })).toMatchObject({ ok: false });
  });

  it("depois de remover o último prato, pede um prato", () => {
    expect(canPublish({ ...ready, dishes: [] })).toEqual({
      ok: false,
      reason: "Adicione pelo menos um prato com foto e nota.",
    });
  });
});

describe("replace-photo · foto cortada depois de virar prato", () => {
  const base = draftReducer(emptyDraft, {
    type: "photos",
    photos: [{ uri: "ph://a", width: 4000, height: 3000 }],
    makeId: () => "d1",
  });

  it("troca a foto do prato (mesmo prato, nome e nota preservados)", () => {
    const named = draftReducer(base, { type: "dish", dish: { ...base.dishes[0]!, name: "Pão de queijo", rating: 5 } });
    const next = draftReducer(named, {
      type: "replace-photo",
      from: "ph://a",
      photo: { uri: "file:///corte.jpg", width: 3000, height: 3000 },
    });
    expect(next.dishes).toHaveLength(1);
    expect(next.dishes[0]).toMatchObject({
      id: "d1",
      name: "Pão de queijo",
      rating: 5,
      imageUrl: "file:///corte.jpg",
      photo: { width: 3000, height: 3000 },
    });
  });

  it("foto que ainda não virou prato: nada muda", () => {
    const next = draftReducer(base, {
      type: "replace-photo",
      from: "ph://outra",
      photo: { uri: "file:///corte.jpg", width: 10, height: 10 },
    });
    expect(next).toBe(base);
  });
});
