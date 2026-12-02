import { criarCliente } from "@/data/api/cliente";
import { adicionarALista, carregarEatlist, carregarLista, carregarPicker, criarCriadorDeListas } from "@/data/api/eatlist";
import type { MealDto } from "@/data/api/schemas";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";
const EU = { id: "eu", username: "lucas", nome: "Lucas", avatarUrl: null };
const ctx = { apiUrl: API, now: Date.parse("2026-12-02T12:00:00Z") };

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
  return { api, cliente };
}

const foto = (id: string) => ({ id, url: `/api/fotos/${id}/conteudo`, urlMiniatura: `/api/fotos/${id}/miniatura`, largura: 600, altura: 800 });
const quadrada = (id: string) => ({ ...foto(id), altura: 600 });
const resumoRestaurante = (id: string) => ({
  id, nome: `Lugar ${id}`, bairro: "Centro", endereco: null, latitude: null, longitude: null, categoria: "BAR",
  origem: "OVERTURE", situacao: "ATIVO", googlePlaceId: null, overtureId: null, atribuicaoCatalogo: null, versao: 0,
});
const resumido = (id: string, capa: string | null = null) => ({
  restaurante: resumoRestaurante(id), capa: capa ? foto(capa) : null, notaMedia: 4.5, quantidadeAvaliacoes: 3,
});
const card = (id: string, fotoId: string | null = `f-${id}`): MealDto => ({
  id,
  autor: { id: "ana", username: "ana", nome: "Ana", avatar: null },
  restaurante: { id: "r1", nome: "Lugar r1", bairro: "Centro", categoria: "BAR" },
  dishes: [{ id: `${id}-d`, nome: "Prato", nota: 4, preco: null, foto: fotoId ? foto(fotoId) : null }],
  notaOverall: 4,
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
  salvaPorMim: true,
  seguindoAutor: false,
});
const dono = { id: "eu", username: "lucas", nome: "Lucas" };
const url = (id: string) => `${API}/api/fotos/${id}/conteudo`;

describe("Eatlist · aba", () => {
  it("listas (minhas e salvas), posts salvos e restaurantes salvos, no formato das telas", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/eu/listas?limite=50", {
      status: 200,
      corpo: {
        itens: [
          { id: "l1", titulo: "Visitas", descricao: "", dono, minha: true, capa: quadrada("c1"), quantidadeMeals: 2, quantidadeRestaurantes: 1, fotos: [foto("x")] },
          { id: "l2", titulo: "Da Ana", descricao: "", dono: { id: "ana", username: "ana", nome: "Ana" }, minha: false, capa: null,
            quantidadeMeals: 5, quantidadeRestaurantes: 0, fotos: ["a", "b", "c", "d"].map(foto) },
          { id: "l3", titulo: "Vazia", descricao: "", dono, minha: true, capa: null, quantidadeMeals: 0, quantidadeRestaurantes: 0, fotos: [] },
        ],
        pagina: 0,
        total: 3,
      },
    });
    api.responder("GET /api/eu/salvos/meals?limite=50", { status: 200, corpo: { itens: [card("m1")], proximoCursor: null } });
    api.responder("GET /api/eu/salvos/restaurantes?limite=50", {
      status: 200,
      corpo: { itens: [{ ...resumido("r1", "cr"), salvoEm: "2026-12-01T00:00:00Z" }], proximoCursor: null },
    });
    const eatlist = await carregarEatlist(cliente, ctx);
    expect(eatlist.lists.map((l) => [l.collection.id, l.collection.title, l.mealCount, l.restaurantCount, l.cover])).toEqual([
      ["l1", "Visitas", 2, 1, { kind: "photo", url: url("c1") }],
      ["l2", "Da Ana", 5, 0, { kind: "grid", urls: ["a", "b", "c", "d"].map(url) }],
      ["l3", "Vazia", 0, 0, { kind: "empty" }],
    ]);
    expect(eatlist.lists[1]?.collection.owner).toMatchObject({ id: "ana", username: "ana" });
    expect(eatlist.meals.map((m) => m.id)).toEqual(["m1"]);
    expect(eatlist.restaurants).toEqual([
      { restaurant: { id: "r1", name: "Lugar r1", category: "Bar", location: "Centro" }, coverUrl: url("cr"), reviews: 3, average: 4.5 },
    ]);
  });
});

describe("Eatlist · lista", () => {
  it("abre com os itens, a capa pela regra do app e se é minha", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/listas/l1", {
      status: 200,
      corpo: { id: "l1", titulo: "Visitas", descricao: "Os melhores", dono, minha: true, salvaPorMim: false, capa: null,
        meals: [card("m1", null), card("m2")], restaurantes: [resumido("r9", "cr9")] },
    });
    const lista = await carregarLista(cliente, ctx, EU, "l1");
    expect(lista).toMatchObject({
      mine: true,
      collection: { id: "l1", title: "Visitas", description: "Os melhores", mealIds: ["m1", "m2"], restaurantIds: ["r9"], coverUrl: null },
      // Sem capa própria: a 1ª meal com foto (o restaurante só entra se nenhuma meal tiver foto).
      cover: { kind: "photo", url: url("f-m2") },
    });
    expect(lista?.meals.map((m) => m.id)).toEqual(["m1", "m2"]);
    expect(lista?.restaurants[0]?.restaurant.id).toBe("r9");
  });

  it("capa própria aprovada vence; lista que não existe é null", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/listas/l1", {
      status: 200,
      corpo: { id: "l1", titulo: "T", descricao: "", dono, minha: false, salvaPorMim: true, capa: quadrada("cp"), meals: [card("m1")], restaurantes: [] },
    });
    api.responder("GET /api/listas/x", { status: 404, corpo: { status: 404 } });
    await expect(carregarLista(cliente, ctx, EU, "l1")).resolves.toMatchObject({ mine: false, cover: { kind: "photo", url: url("cp") } });
    await expect(carregarLista(cliente, ctx, EU, "x")).resolves.toBeNull();
  });
});

describe("Eatlist · escolher posts, criar e adicionar", () => {
  it("seletor: meus posts e o que salvei", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/usuarios/eu/meals?limite=50", { status: 200, corpo: { itens: [card("meu")], proximoCursor: null } });
    api.responder("GET /api/eu/salvos/meals?limite=50", { status: 200, corpo: { itens: [card("salvo")], proximoCursor: null } });
    api.responder("GET /api/eu/salvos/restaurantes?limite=50", { status: 200, corpo: { itens: [{ ...resumido("r1"), salvoEm: "2026-12-01T00:00:00Z" }], proximoCursor: null } });
    const picker = await carregarPicker(cliente, ctx, EU);
    expect([picker.mine.map((m) => m.id), picker.savedMeals.map((m) => m.id), picker.savedRestaurants.map((r) => r.restaurant.id)]).toEqual([
      ["meu"], ["salvo"], ["r1"],
    ]);
  });

  const listaCriada = { status: 201, corpo: { id: "nova", titulo: "Visitas", descricao: "", dono, minha: true, salvaPorMim: false, capa: null, meals: [], restaurantes: [] } };
  const fotoEnviada = {
    status: 201,
    corpo: { id: "cp", status: "APROVADA", atual: true, largura: 800, altura: 800, mensagem: null, url: null, urlMiniatura: null,
      criadaEm: "2026-12-02T12:00:00Z", atualizadaEm: "2026-12-02T12:00:00Z" },
  };

  it("criar: POST com Idempotency-Key e, com foto escolhida, a capa em seguida", async () => {
    const { api, cliente } = montar();
    api.responder("POST /api/listas", listaCriada);
    api.responder("POST /api/listas/nova/capa", fotoEnviada);
    const criar = criarCriadorDeListas(cliente, () => "k1");
    await expect(
      criar({ title: " Visitas ", description: "", coverUrl: "file:///capa.jpg", mealIds: ["m1"], restaurantIds: ["r1"] }),
    ).resolves.toBe("nova");
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`)).toEqual(["POST /api/listas", "POST /api/listas/nova/capa"]);
    expect(api.chamadas[0]).toMatchObject({ corpo: { titulo: "Visitas", descricao: "", mealIds: ["m1"], restauranteIds: ["r1"] } });
    expect(api.chamadas[0]?.headers["Idempotency-Key"]).toBe("k1");
  });

  it("criar de novo depois de falhar usa a mesma chave (não duplica); a capa que falha não perde a lista", async () => {
    const { api, cliente } = montar();
    const chaves = ["k1", "k2"];
    api.responder("POST /api/listas", "rede", listaCriada);
    api.responder("POST /api/listas/nova/capa", { status: 400, corpo: { status: 400, detail: "A foto deve estar na proporção 1:1." } });
    const criar = criarCriadorDeListas(cliente, () => chaves.shift()!);
    const pedido = { title: "Visitas", description: "", coverUrl: "file:///capa.jpg", mealIds: [], restaurantIds: [] };
    await expect(criar(pedido)).rejects.toThrow();
    await expect(criar(pedido)).resolves.toBe("nova");
    expect(api.chamadas.filter((c) => c.url.endsWith("/api/listas")).map((c) => c.headers["Idempotency-Key"])).toEqual(["k1", "k1"]);
  });

  it("adicionar: POST dos itens no fim da lista", async () => {
    const { api, cliente } = montar();
    api.responder("POST /api/listas/l1/itens", { status: 200, corpo: { id: "l1", titulo: "T", descricao: "", dono, minha: true, salvaPorMim: false, capa: null, meals: [], restaurantes: [] } });
    await adicionarALista(cliente, "l1", { mealIds: ["m1"], restaurantIds: ["r1"] });
    expect(api.chamadas[0]).toMatchObject({ metodo: "POST", corpo: { mealIds: ["m1"], restauranteIds: ["r1"] } });
  });
});
