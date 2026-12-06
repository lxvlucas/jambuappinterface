import { QueryClient, type InfiniteData } from "@tanstack/react-query";
import { criarCliente } from "@/data/api/cliente";
import type { MealDto } from "@/data/api/schemas";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";
import { criarAcoesDoPost, criarComentador } from "@/data/acoes-do-post";
import {
  carregarEu,
  carregarMeal,
  carregarPaginaFeed,
  carregarPerfil,
  carregarPostsDoPerfil,
  carregarPostsDoRestaurante,
  carregarRestaurante,
  feedKeys,
  mealKeys,
  profileKeys,
  restaurantKeys,
  type PaginaFeed,
} from "@/data/api/remoto";

const API = "https://api.jambu.test";
const NOW = Date.parse("2026-12-01T15:00:00Z");
const EU = { id: "eu", username: "lucas", nome: "Lucas", avatarUrl: null };

const card = (id: string, extra: Partial<MealDto> = {}): MealDto => ({
  id,
  autor: { id: "ana", username: "ana", nome: "Ana", avatar: null },
  restaurante: { id: "r1", nome: "Coisas do Pará", bairro: "Cohajap", categoria: "LANCHONETE" },
  dishes: [{ id: `${id}-d1`, nome: "Tacacá", nota: 4.5, preco: null, foto: null }],
  notaOverall: 4.5,
  review: null,
  reviewMarks: [],
  choiceDishId: null,
  modalidade: null,
  dataRefeicao: "2026-12-01",
  publicadaEm: "2026-12-01T12:00:00Z",
  editadaEm: null,
  versao: 0,
  curtidas: 3,
  comentarios: 1,
  curtidaPorMim: false,
  salvaPorMim: false,
  seguindoAutor: false,
  ...extra,
});

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
  const ctx = { apiUrl: API, now: NOW };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
  return { api, cliente, ctx, queryClient };
}

/** Tudo que ainda não terminou (fila de ações) termina antes de conferir. */
const esvaziar = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("dados remotos · carregar", () => {
  it("quem sou eu: conta + foto aprovada do perfil", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/usuarios/me", { status: 200, corpo: { id: "eu", username: "lucas", email: "l@x.test", nome: "Lucas", bio: "" } });
    api.responder("GET /api/usuarios/eu", {
      status: 200,
      corpo: {
        id: "eu", username: "lucas", nome: "Lucas", bio: "", seguidores: 0, seguindo: 0, quantidadeMeals: 0, seguidoPorMim: false,
        foto: { id: "f", url: "/api/fotos/f/conteudo", urlMiniatura: "/api/fotos/f/miniatura", largura: 600, altura: 800 },
      },
    });
    await expect(carregarEu(cliente, ctx.apiUrl)).resolves.toEqual({
      id: "eu", username: "lucas", nome: "Lucas", avatarUrl: `${API}/api/fotos/f/conteudo`,
    });
  });

  it("feed por cursor, na aba certa, com o que é de quem lê", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/feed?aba=SEGUINDO&limite=20", {
      status: 200,
      corpo: { itens: [card("m1", { curtidaPorMim: true, seguindoAutor: true }), card("m2", { autor: { id: "eu", username: "lucas", nome: "Lucas", avatar: null } })], proximoCursor: "c2" },
    });
    api.responder("GET /api/feed?aba=SEGUINDO&limite=20&cursor=c2", { status: 200, corpo: { itens: [card("m3", { salvaPorMim: true })], proximoCursor: null } });
    const primeira = await carregarPaginaFeed(cliente, ctx, EU.id, "following", null);
    expect(primeira.proximoCursor).toBe("c2");
    expect(primeira.itens.map((v) => [v.meal.id, v.liked, v.saved, v.following, v.mine])).toEqual([
      ["m1", true, false, true, false],
      ["m2", false, false, false, true],
    ]);
    const segunda = await carregarPaginaFeed(cliente, ctx, EU.id, "following", "c2");
    expect(segunda).toMatchObject({ proximoCursor: null, itens: [{ saved: true }] });
  });

  it("post com a 1ª página de comentários (até 50), do mais antigo ao mais novo", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/meals/m1", { status: 200, corpo: card("m1") });
    api.responder("GET /api/meals/m1/comentarios?limite=50", {
      status: 200,
      corpo: { itens: [{ id: "c1", autor: { id: "bia", username: "bia", nome: "Bia" }, texto: "Que tacacá!", criadoEm: "2026-12-01T14:00:00Z" }], proximoCursor: null },
    });
    const detalhe = await carregarMeal(cliente, ctx, EU, "m1");
    expect(detalhe?.meal.comments).toEqual([
      { id: "c1", name: "Bia", username: "bia", avatarUrl: "", text: "Que tacacá!", timeAgo: expect.any(String), parentId: null },
    ]);
    expect(detalhe?.viewerAvatarUrl).toBeNull();
  });

  it("post que não existe (ou saiu pela moderação) é null, não erro", async () => {
    const { api, cliente, ctx } = montar();
    const sumiu = { status: 404, corpo: { status: 404, detail: "Não encontrado." } };
    api.responder("GET /api/meals/x", sumiu);
    api.responder("GET /api/meals/x/comentarios?limite=50", sumiu);
    await expect(carregarMeal(cliente, ctx, EU, "x")).resolves.toBeNull();
  });
});

describe("ações do post · curtir, salvar, seguir (otimistas)", () => {
  function comFeed() {
    const base = montar();
    const view = { meal: { id: "m1", user: { id: "ana" }, stats: { likesCount: 3 } }, liked: false, saved: false, following: false, mine: false };
    const pagina = { itens: [view], proximoCursor: null } as unknown as PaginaFeed;
    base.queryClient.setQueryData<InfiniteData<PaginaFeed>>(feedKeys.tab("forYou"), { pages: [pagina], pageParams: [null] });
    base.queryClient.setQueryData(mealKeys.detail("m1"), { ...view, viewerAvatarUrl: null });
    const acoes = criarAcoesDoPost(base.queryClient, base.cliente);
    const doFeed = () => base.queryClient.getQueryData<InfiniteData<PaginaFeed>>(feedKeys.tab("forYou"))!.pages[0]!.itens[0]!;
    const doPost = () => base.queryClient.getQueryData<{ liked: boolean; following: boolean; meal: { stats: { likesCount: number } } }>(mealKeys.detail("m1"))!;
    return { ...base, acoes, doFeed, doPost };
  }

  it("curtir muda na hora no feed e no post, e manda PUT", async () => {
    const { api, acoes, doFeed, doPost } = comFeed();
    api.responder("PUT /api/meals/m1/curtida", { status: 204 });
    acoes.curtir("m1");
    expect(doFeed()).toMatchObject({ liked: true, meal: { stats: { likesCount: 4 } } });
    expect(doPost()).toMatchObject({ liked: true, meal: { stats: { likesCount: 4 } } });
    await esvaziar();
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`)).toEqual(["PUT /api/meals/m1/curtida"]);
  });

  it("curtir duas vezes rápido: PUT e depois DELETE, nessa ordem, e termina sem curtida", async () => {
    const { api, acoes, doFeed } = comFeed();
    let soltar: () => void = () => {};
    api.responder("PUT /api/meals/m1/curtida", new Promise((resolve) => (soltar = () => resolve({ status: 204 }))));
    api.responder("DELETE /api/meals/m1/curtida", { status: 204 });
    acoes.curtir("m1");
    acoes.curtir("m1");
    expect(doFeed()).toMatchObject({ liked: false, meal: { stats: { likesCount: 3 } } });
    await esvaziar();
    expect(api.chamadas.map((c) => c.metodo)).toEqual(["PUT"]);
    soltar();
    await esvaziar();
    await esvaziar();
    expect(api.chamadas.map((c) => c.metodo)).toEqual(["PUT", "DELETE"]);
  });

  it("erro ao curtir desfaz na tela", async () => {
    const { api, acoes, doFeed } = comFeed();
    api.responder("PUT /api/meals/m1/curtida", { status: 400, corpo: { status: 400, detail: "Não deu." } });
    acoes.curtir("m1");
    expect(doFeed().liked).toBe(true);
    await esvaziar();
    await esvaziar();
    expect(doFeed()).toMatchObject({ liked: false, meal: { stats: { likesCount: 3 } } });
  });

  it("apagar manda DELETE e tira o post do feed e da tela do post", async () => {
    const { api, acoes, queryClient } = comFeed();
    api.responder("DELETE /api/meals/m1", { status: 204 });
    await acoes.apagar("m1");
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`)).toEqual(["DELETE /api/meals/m1"]);
    expect(queryClient.getQueryData<InfiniteData<PaginaFeed>>(feedKeys.tab("forYou"))!.pages[0]!.itens).toEqual([]);
    expect(queryClient.getQueryData(mealKeys.detail("m1"))).toBeUndefined();
  });

  it("apagar recusado pela API: o post continua e o erro chega a quem chamou", async () => {
    const { api, acoes, doFeed } = comFeed();
    api.responder("DELETE /api/meals/m1", { status: 403, corpo: { status: 403, codigo: "PROIBIDO", detail: "Não é seu." } });
    await expect(acoes.apagar("m1")).rejects.toThrow("Não é seu.");
    expect(doFeed().meal.id).toBe("m1");
  });

  it("salvar usa a rota de salvos; seguir marca todos os posts da pessoa", async () => {
    const { api, acoes, doFeed, doPost } = comFeed();
    api.responder("PUT /api/meals/m1/salvo", { status: 204 });
    api.responder("PUT /api/usuarios/ana/seguimento", { status: 204 });
    acoes.salvar("m1");
    acoes.seguir("ana");
    expect(doFeed()).toMatchObject({ saved: true, following: true });
    expect(doPost().following).toBe(true);
    await esvaziar();
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`).sort()).toEqual(["PUT /api/meals/m1/salvo", "PUT /api/usuarios/ana/seguimento"]);
  });
});

describe("comentar · Idempotency-Key", () => {
  it("tentar de novo depois de falhar reaproveita a mesma chave; a seguinte é nova", async () => {
    const { api, cliente } = montar();
    const ids = ["k1", "k2"];
    const comentar = criarComentador(cliente, () => ids.shift()!);
    const resposta = { status: 201, corpo: { id: "c1", autor: { id: "eu", username: "lucas", nome: "Lucas" }, texto: "Oi", criadoEm: "2026-12-01T15:00:00Z" } };
    api.responder("POST /api/meals/m1/comentarios", "rede", resposta, resposta);
    await expect(comentar("m1", "Oi")).rejects.toThrow();
    await comentar("m1", "Oi");
    await comentar("m1", "Oi");
    expect(api.chamadas.map((c) => c.headers["Idempotency-Key"])).toEqual(["k1", "k1", "k2"]);
  });

  it("resposta a comentário ainda não existe na API: recusa sem chamar", async () => {
    const { api, cliente } = montar();
    const comentar = criarComentador(cliente, () => "k");
    await expect(comentar("m1", "Oi", "c1")).rejects.toThrow("Respostas");
    expect(api.chamadas).toHaveLength(0);
  });
});

const perfilApi = (extra: Record<string, unknown> = {}) => ({
  id: "ana", username: "ana", nome: "Ana", bio: "Comida paraense", seguidores: 10, seguindo: 4, quantidadeMeals: 37,
  foto: null, seguidoPorMim: true, ...extra,
});
const restauranteApi = (extra: Record<string, unknown> = {}) => ({
  id: "r1", googlePlaceId: null, nome: "Coisas do Pará", bairro: "Cohajap", endereco: "Rua 7, Cohajap",
  dadosExternosDisponiveis: false, origem: "OVERTURE", googleMapsUri: null, atribuicoes: [], atribuicaoGoogleMaps: null,
  notaMedia: 4.25, quantidadeAvaliacoes: 12, quantidadePratos: 30, situacao: "ATIVO", latitude: -2.5, longitude: -44.2,
  categoria: "LANCHONETE", overtureId: null, atribuicaoCatalogo: null, versao: 0, ultimaAvaliacaoEm: null, salvoPorMim: false,
  ...extra,
});

describe("dados remotos · perfil e restaurante (5b)", () => {
  it("perfil de outra pessoa: números da API (não os posts carregados) e se eu sigo", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/usuarios/ana", { status: 200, corpo: perfilApi() });
    await expect(carregarPerfil(cliente, ctx, EU, "ana")).resolves.toEqual({
      person: { id: "ana", name: "Ana", username: "ana", avatarUrl: "", bio: "Comida paraense" },
      mine: false, following: true, followers: 10, followingCount: 4, postsCount: 37,
    });
  });

  it("\"me\" é o meu perfil: usa o meu id e não segue a si mesmo", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/usuarios/eu", { status: 200, corpo: perfilApi({ id: "eu", username: "lucas", nome: "Lucas", seguidoPorMim: false }) });
    await expect(carregarPerfil(cliente, ctx, EU, "me")).resolves.toMatchObject({ mine: true, following: false });
  });

  it("perfil que não existe é null", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/usuarios/x", { status: 404, corpo: { status: 404 } });
    await expect(carregarPerfil(cliente, ctx, EU, "x")).resolves.toBeNull();
  });

  it("posts do perfil por cursor", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/usuarios/ana/meals?limite=21&cursor=c1", { status: 200, corpo: { itens: [card("m1")], proximoCursor: null } });
    const pagina = await carregarPostsDoPerfil(cliente, ctx, "ana", "c1");
    expect(pagina).toMatchObject({ proximoCursor: null, itens: [{ id: "m1" }] });
  });

  it("restaurante: resumo da API (avaliações, pratos e nota média) e se eu salvei", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes/r1", { status: 200, corpo: restauranteApi({ salvoPorMim: true }) });
    await expect(carregarRestaurante(cliente, "r1")).resolves.toEqual({
      restaurant: { id: "r1", name: "Coisas do Pará", category: "Lanchonete", location: "Cohajap" },
      saved: true,
      summary: { reviews: 12, dishes: 30, average: 4.25 },
    });
  });

  it("restaurante sem avaliação: média null; inexistente: null", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes/r1", { status: 200, corpo: restauranteApi({ notaMedia: null, quantidadeAvaliacoes: 0, quantidadePratos: 0 }) });
    api.responder("GET /api/restaurantes/x", { status: 404, corpo: { status: 404 } });
    await expect(carregarRestaurante(cliente, "r1")).resolves.toMatchObject({ summary: { reviews: 0, dishes: 0, average: null } });
    await expect(carregarRestaurante(cliente, "x")).resolves.toBeNull();
  });

  it("posts do restaurante na ordem do filtro, pela API", async () => {
    const { api, cliente, ctx } = montar();
    api.responder("GET /api/restaurantes/r1/meals?ordem=CURTIDAS&limite=21", { status: 200, corpo: { itens: [card("m2")], proximoCursor: "p" } });
    api.responder("GET /api/restaurantes/r1/meals?ordem=ANTIGAS&limite=21", { status: 200, corpo: { itens: [], proximoCursor: null } });
    await expect(carregarPostsDoRestaurante(cliente, ctx, "r1", "liked", null)).resolves.toMatchObject({ proximoCursor: "p", itens: [{ id: "m2" }] });
    await expect(carregarPostsDoRestaurante(cliente, ctx, "r1", "oldest", null)).resolves.toMatchObject({ itens: [] });
  });

  it("seguir pelo perfil muda na hora o botão e os seguidores", async () => {
    const { api, cliente, queryClient } = montar();
    queryClient.setQueryData(profileKeys.user("ana"), { person: { id: "ana" }, mine: false, following: false, followers: 10, followingCount: 4, postsCount: 1 });
    api.responder("PUT /api/usuarios/ana/seguimento", { status: 204 });
    criarAcoesDoPost(queryClient, cliente).seguir("ana");
    expect(queryClient.getQueryData(profileKeys.user("ana"))).toMatchObject({ following: true, followers: 11 });
    await esvaziar();
    expect(api.chamadas.map((c) => c.metodo)).toEqual(["PUT"]);
  });

  it("salvar restaurante muda na hora e usa a rota de salvos do restaurante", async () => {
    const { api, cliente, queryClient } = montar();
    queryClient.setQueryData(restaurantKeys.detail("r1"), { restaurant: { id: "r1" }, saved: true, summary: { reviews: 0, dishes: 0, average: null } });
    api.responder("DELETE /api/restaurantes/r1/salvo", { status: 204 });
    criarAcoesDoPost(queryClient, cliente).salvarRestaurante("r1");
    expect(queryClient.getQueryData(restaurantKeys.detail("r1"))).toMatchObject({ saved: false });
    await esvaziar();
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`)).toEqual(["DELETE /api/restaurantes/r1/salvo"]);
  });
});
