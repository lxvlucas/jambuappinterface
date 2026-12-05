import { criarCliente } from "@/data/api/cliente";
import { sugestoesSchema, type MealDto } from "@/data/api/schemas";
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

  it("busca no catálogo do Jambu pela API, com o token da sessão de busca", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=caf%C3%A9%20do&tokenSessao=s1", {
      status: 200,
      corpo: { resultados: [], locais: [resumo("r1", "Café do Porto"), resumo("r2", "Café da Ilha", null)], itens: [], estadoExterno: "TERMO_CURTO",
        podeVerMais: false, podeAdicionar: true, tokenSessao: "s1", atribuicaoGoogleMaps: null },
    });
    await expect(buscarRestaurantes(cliente, "café do", "s1")).resolves.toEqual({
      locais: [
        { id: "r1", name: "Café do Porto", category: "Restaurante", location: "Cohajap" },
        { id: "r2", name: "Café da Ilha", category: "Restaurante", location: "Rua 7, São Luís" },
      ],
      google: [],
      atribuicaoGoogle: null,
      podeVerMais: false,
    });
  });

  it("traz as sugestões do Google à parte, com a atribuição, e amplia quando pedido", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/restaurantes?termo=aka&tokenSessao=s1&ampliar=true", {
      status: 200,
      corpo: {
        resultados: [],
        locais: [],
        itens: [{ descricao: "Aka Sushi, Av. dos Holandeses, São Luís", googlePlaceId: "gp1", nome: "Aka Sushi", endereco: "Av. dos Holandeses, São Luís" }],
        estadoExterno: "DISPONIVEL",
        podeVerMais: false,
        podeAdicionar: true,
        tokenSessao: "s1",
        atribuicaoGoogleMaps: "Google Maps",
      },
    });
    await expect(buscarRestaurantes(cliente, "aka", "s1", true)).resolves.toEqual({
      locais: [],
      google: [{ googlePlaceId: "gp1", descricao: "Aka Sushi, Av. dos Holandeses, São Luís" }],
      atribuicaoGoogle: "Google Maps",
      podeVerMais: false,
    });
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
