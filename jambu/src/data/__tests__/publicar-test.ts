import { criarCliente } from "@/data/api/cliente";
import { sugestoesSchema, type MealDto } from "@/data/api/schemas";
import { BuscaAguarde } from "@/data/api/busca-endereco";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";
import { buscarRestaurantes, carregarRecentes, criarPublicador, termoBuscavel } from "@/data/api/publicar";
import type { ReviewDraft } from "@/domain/jambu";

const API = "https://api.jambu.test";
const EU = { id: "eu", username: "lucas", nome: "Lucas", avatarUrl: null };

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
  return { api, cliente };
}

const resumo = (id: string, nome: string, bairro: string | null = "Cohajap") => ({
  id, nome, bairro, endereco: "Rua 7, São Luís", latitude: -2.5, longitude: -44.2, categoria: "RESTAURANTE",
  origem: "OVERTURE", situacao: "ATIVO", googlePlaceId: null, overtureId: null, atribuicaoCatalogo: null, versao: 0,
});

const fotoResposta = (id: string) => ({
  id, status: "APROVADA", atual: true, largura: 600, altura: 800, mensagem: null, url: null, urlMiniatura: null,
  criadaEm: "2026-12-02T10:00:00Z", atualizadaEm: "2026-12-02T10:00:00Z",
});

const card = (id: string, restaurante: { id: string; nome: string }): MealDto => ({
  id,
  autor: { id: "eu", username: "lucas", nome: "Lucas", avatar: null },
  restaurante: { ...restaurante, bairro: "Centro", categoria: "BAR" },
  dishes: [],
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
  salvaPorMim: false,
  seguindoAutor: false,
});

const rascunho: ReviewDraft = {
  restaurantId: "r1",
  dishes: [
    { id: "d1", name: "Tacacá", imageUrl: "file:///a.jpg", price: null, rating: 4.5 },
    { id: "d2", name: "Pato", imageUrl: "file:///b.jpg", price: 40, rating: 4 },
  ],
  review: "Bom",
  choiceDishId: null,
};

describe("busca · lista única da API (E3)", () => {
  const corpo = (resultados: unknown[]) => ({
    resultados, locais: [], itens: [], estadoExterno: "DISPONIVEL", podeVerMais: false, podeAdicionar: true,
    tokenSessao: "s1", atribuicaoGoogleMaps: "Google Maps",
  });

  it("lê o Jambu com nota e o Google com nome e endereço, nessa ordem", () => {
    const lida = sugestoesSchema.parse(corpo([
      { tipo: "JAMBU", nome: "Aka Sushi", endereco: "Av. Litorânea, 8, Calhau", restaurante: resumo("r1", "Aka Sushi"),
        googlePlaceId: null, notaMedia: 4.5, quantidadeAvaliacoes: 3 },
      { tipo: "GOOGLE", nome: "Akaya", endereco: "Renascença", restaurante: null, googlePlaceId: "gp1", notaMedia: null,
        quantidadeAvaliacoes: 0 },
    ]));
    expect(lida.resultados.map((r) => [r.tipo, r.nome, r.endereco])).toEqual([
      ["JAMBU", "Aka Sushi", "Av. Litorânea, 8, Calhau"],
      ["GOOGLE", "Akaya", "Renascença"],
    ]);
  });

  it("recusa um tipo que a API não conhece", () => {
    expect(() => sugestoesSchema.parse(corpo([
      { tipo: "OUTRO", nome: "X", endereco: null, restaurante: null, googlePlaceId: null, notaMedia: null, quantidadeAvaliacoes: 0 },
    ]))).toThrow();
  });
});

describe("publicar · busca do restaurante", () => {
  it("só busca com 2 letras ou números (a regra da API), sem acento e pontuação contando", () => {
    expect(["", "a", " é ", "!!", "a!"].map(termoBuscavel)).toEqual([false, false, false, false, false]);
    expect(["ab", "Café", " 7a "].map(termoBuscavel)).toEqual([true, true, true]);
  });

  const resposta = (extra: Record<string, unknown>) => ({
    resultados: [], locais: [], itens: [], estadoExterno: "DISPONIVEL", podeVerMais: false, podeAdicionar: true,
    tokenSessao: "s1", atribuicaoGoogleMaps: null, ...extra,
  });

  it("devolve a lista única na ordem da API: Jambu com nota e endereço, Google com nome e endereço", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=mister%20burger&tokenSessao=s1", {
      status: 200,
      corpo: resposta({
        resultados: [
          { tipo: "JAMBU", nome: "Mister Burger", endereco: "Rua 7, Parque Shalom", restaurante: resumo("r1", "Mister Burger"),
            googlePlaceId: null, notaMedia: 4.5, quantidadeAvaliacoes: 3 },
          { tipo: "GOOGLE", nome: "Mister Burger", endereco: "Av. dos Holandeses", restaurante: null, googlePlaceId: "gp1",
            notaMedia: null, quantidadeAvaliacoes: 0 },
        ],
        atribuicaoGoogleMaps: "Google Maps",
      }),
    });
    await expect(buscarRestaurantes(cliente, "mister burger", "s1")).resolves.toEqual({
      itens: [
        { tipo: "jambu", restaurant: { id: "r1", name: "Mister Burger", category: "Restaurante", location: "Cohajap" },
          endereco: "Rua 7, Parque Shalom", nota: 4.5, avaliacoes: 3 },
        { tipo: "google", googlePlaceId: "gp1", nome: "Mister Burger", endereco: "Av. dos Holandeses" },
      ],
      atribuicaoGoogle: "Google Maps",
      podeBuscarNoGoogle: false,
    });
  });

  it("restaurante ligado sem nome próprio usa o nome da linha", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1", {
      status: 200,
      corpo: resposta({
        resultados: [{ tipo: "JAMBU", nome: "Aka Sushi", endereco: "Calhau", restaurante: { ...resumo("r1", "x"), nome: null },
          googlePlaceId: null, notaMedia: null, quantidadeAvaliacoes: 0 }],
      }),
    });
    const { itens } = await buscarRestaurantes(cliente, "aka", "s1");
    expect(itens[0]).toMatchObject({ tipo: "jambu", restaurant: { id: "r1", name: "Aka Sushi" }, nota: null });
  });

  it("oferece buscar no Google só quando a API pulou o Google, e repete com ampliar", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=burger&tokenSessao=s1", {
      status: 200, corpo: resposta({ estadoExterno: "NAO_SOLICITADO", podeVerMais: true }),
    });
    api.responder("GET /api/restaurantes?termo=burger&tokenSessao=s1&ampliar=true", {
      status: 200, corpo: resposta({ estadoExterno: "DISPONIVEL", podeVerMais: false }),
    });
    api.responder("GET /api/restaurantes?termo=mi&tokenSessao=s1", {
      status: 200, corpo: resposta({ estadoExterno: "TERMO_CURTO", podeVerMais: false }),
    });
    expect((await buscarRestaurantes(cliente, "burger", "s1")).podeBuscarNoGoogle).toBe(true);
    expect((await buscarRestaurantes(cliente, "burger", "s1", true)).podeBuscarNoGoogle).toBe(false);
    expect((await buscarRestaurantes(cliente, "mi", "s1")).podeBuscarNoGoogle).toBe(false);
  });

  it("sem item do Google, não mostra a atribuição", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1", {
      status: 200, corpo: resposta({ atribuicaoGoogleMaps: "Google Maps" }),
    });
    expect((await buscarRestaurantes(cliente, "aka", "s1")).atribuicaoGoogle).toBeNull();
  });

  it("item do Google sem texto de atribuição da API ainda mostra a atribuição do Google Maps", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1", {
      status: 200,
      corpo: resposta({ resultados: [{ tipo: "GOOGLE", nome: "Akaya", endereco: null, restaurante: null, googlePlaceId: "gp1",
        notaMedia: null, quantidadeAvaliacoes: 0 }] }),
    });
    expect((await buscarRestaurantes(cliente, "aka", "s1")).atribuicaoGoogle).toBe("Google Maps");
  });

  it("restaurante sem nome nenhum (nem o da linha) não vira linha em branco", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1", {
      status: 200,
      corpo: resposta({ resultados: [{ tipo: "JAMBU", nome: null, endereco: null, restaurante: { ...resumo("r1", "x"), nome: null },
        googlePlaceId: null, notaMedia: null, quantidadeAvaliacoes: 0 }] }),
    });
    expect((await buscarRestaurantes(cliente, "aka", "s1")).itens).toEqual([]);
  });

  it("AGUARDE (mais de uma busca por segundo) lança BuscaAguarde para o hook tentar de novo", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1", {
      status: 200, corpo: resposta({ estadoExterno: "AGUARDE" }),
    });
    await expect(buscarRestaurantes(cliente, "aka", "s1")).rejects.toBeInstanceOf(BuscaAguarde);
  });

  it("recentes: restaurantes dos meus últimos posts, sem repetir, até 5", async () => {
    const { api, cliente } = montar();
    const lugares = ["a", "b", "a", "c", "d", "e", "f"].map((id) => ({ id, nome: `Lugar ${id}` }));
    api.responder("GET /api/usuarios/eu/meals?limite=21", {
      status: 200,
      corpo: { itens: lugares.map((r, i) => card(`m${i}`, r)), proximoCursor: null },
    });
    const recentes = await carregarRecentes(cliente, { apiUrl: API }, EU);
    expect(recentes.map((r) => r.id)).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("publicar · fotos e post", () => {
  const rotas = (api: ReturnType<typeof criarFetchFalso>) => api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`);

  it("envia cada foto (multipart) e depois publica com os fotoIds e a Idempotency-Key", async () => {
    const { api, cliente } = montar();
    api.responder("POST /api/fotos", { status: 201, corpo: fotoResposta("f1") }, { status: 201, corpo: fotoResposta("f2") });
    api.responder("POST /api/meals", { status: 201, corpo: card("m1", { id: "r1", nome: "Lugar" }) });
    const publicador = criarPublicador(cliente, () => "k1");
    await expect(publicador.publicar(rascunho)).resolves.toMatchObject({ id: "m1" });
    expect(rotas(api)).toEqual(["POST /api/fotos", "POST /api/fotos", "POST /api/meals"]);
    const post = api.chamadas[2]!;
    expect(post.headers["Idempotency-Key"]).toBe("k1");
    expect(post.corpo).toMatchObject({ restauranteId: "r1", dishes: [{ nome: "Tacacá", fotoId: "f1" }, { nome: "Pato", fotoId: "f2" }] });
    // Multipart: o fetch recebe FormData e escolhe o Content-Type (com o boundary).
    expect(api.chamadas[0]?.headers["Content-Type"]).toBeUndefined();
  });

  it("falha no meio: tentar de novo não reenvia a foto que já subiu e repete a mesma chave", async () => {
    const { api, cliente } = montar();
    const chaves = ["k1", "k2"];
    api.responder("POST /api/fotos", { status: 201, corpo: fotoResposta("f1") }, "rede", { status: 201, corpo: fotoResposta("f2") });
    api.responder("POST /api/meals", "rede", { status: 201, corpo: card("m1", { id: "r1", nome: "Lugar" }) });
    const publicador = criarPublicador(cliente, () => chaves.shift()!);
    await expect(publicador.publicar(rascunho)).rejects.toThrow();
    await expect(publicador.publicar(rascunho)).rejects.toThrow();
    await publicador.publicar(rascunho);
    expect(rotas(api)).toEqual(["POST /api/fotos", "POST /api/fotos", "POST /api/fotos", "POST /api/meals", "POST /api/meals"]);
    const chavesUsadas = api.chamadas.filter((c) => c.url.endsWith("/api/meals")).map((c) => c.headers["Idempotency-Key"]);
    expect(chavesUsadas).toEqual(["k1", "k1"]);
  });

  it("recusa da API (400, ex.: foto solta vencida): a próxima tentativa reenvia as fotos com chave nova", async () => {
    const { api, cliente } = montar();
    const chaves = ["k1", "k2"];
    api.responder("POST /api/fotos", ...["f1", "f2", "f3", "f4"].map((id) => ({ status: 201, corpo: fotoResposta(id) })));
    api.responder(
      "POST /api/meals",
      { status: 400, corpo: { status: 400, detail: "Foto inválida: envie de novo pelo app e publique em até 24 horas." } },
      { status: 201, corpo: card("m1", { id: "r1", nome: "Lugar" }) },
    );
    const publicador = criarPublicador(cliente, () => chaves.shift()!);
    await expect(publicador.publicar(rascunho)).rejects.toMatchObject({ status: 400 });
    await publicador.publicar(rascunho);
    const posts = api.chamadas.filter((c) => c.url.endsWith("/api/meals"));
    expect(posts.map((c) => c.headers["Idempotency-Key"])).toEqual(["k1", "k2"]);
    expect(posts[1]?.corpo).toMatchObject({ dishes: [{ fotoId: "f3" }, { fotoId: "f4" }] });
  });

  it("foto trocada no prato sobe de novo; as outras não", async () => {
    const { api, cliente } = montar();
    api.responder("POST /api/fotos", ...["f1", "f2", "f3"].map((id) => ({ status: 201, corpo: fotoResposta(id) })));
    api.responder("POST /api/meals", "rede", { status: 201, corpo: card("m1", { id: "r1", nome: "Lugar" }) });
    const publicador = criarPublicador(cliente, () => "k");
    await expect(publicador.publicar(rascunho)).rejects.toThrow();
    const trocado = { ...rascunho, dishes: [rascunho.dishes[0]!, { ...rascunho.dishes[1]!, imageUrl: "file:///c.jpg" }] };
    await publicador.publicar(trocado);
    expect(api.chamadas.filter((c) => c.url.endsWith("/api/fotos"))).toHaveLength(3);
    expect(api.chamadas.at(-1)?.corpo).toMatchObject({ dishes: [{ fotoId: "f1" }, { fotoId: "f3" }] });
  });
});
