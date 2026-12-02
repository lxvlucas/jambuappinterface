import { criarCliente } from "@/data/api/cliente";
import { buscarNoExplorar, carregarExplorar } from "@/data/api/explorar";
import type { MealDto } from "@/data/api/schemas";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";
import { obterLocalizacaoAproximada, type Gps } from "@/data/localizacao";

const API = "https://api.jambu.test";
const ctx = { apiUrl: API, now: Date.parse("2026-12-02T12:00:00Z") };

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
  return { api, cliente };
}

const card = (id: string): MealDto => ({
  id,
  autor: { id: "ana", username: "ana", nome: "Ana", avatar: null },
  restaurante: { id: "r1", nome: "Lugar", bairro: "Centro", categoria: "BAR" },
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
const resumido = (id: string) => ({
  restaurante: {
    id, nome: `Lugar ${id}`, bairro: "Centro", endereco: null, latitude: null, longitude: null, categoria: "BAR",
    origem: "OVERTURE", situacao: "ATIVO", googlePlaceId: null, overtureId: null, atribuicaoCatalogo: null, versao: 0,
  },
  capa: null, notaMedia: 4, quantidadeAvaliacoes: 2,
});
const pessoa = (id: string) => ({
  id, username: id, nome: `Nome ${id}`, quantidadeMeals: 3,
  avatar: { id: "f", url: "/api/fotos/f/conteudo", urlMiniatura: "/api/fotos/f/miniatura", largura: 600, altura: 800 },
});

describe("Explorar · início", () => {
  it("com localização: manda lat/lon e devolve em alta, restaurantes, pessoas e a região", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/explorar?lat=-2.53&lon=-44.27", {
      status: 200,
      corpo: { regiao: "Alemanha e arredores", emAlta: [card("m1")], restaurantesEmAlta: [resumido("r1")], pessoasParaSeguir: [pessoa("bia")] },
    });
    const inicio = await carregarExplorar(cliente, ctx, { lat: -2.53, lon: -44.27 });
    expect(inicio.region).toBe("Alemanha e arredores");
    expect(inicio.trending.map((m) => m.id)).toEqual(["m1"]);
    expect(inicio.restaurants[0]).toMatchObject({ restaurant: { id: "r1" }, reviews: 2, average: 4 });
    expect(inicio.people).toEqual([{ id: "bia", name: "Nome bia", username: "bia", avatarUrl: `${API}/api/fotos/f/conteudo`, bio: "" }]);
  });

  it("sem localização: não manda lat/lon (a API usa a região dos meus posts ou o geral)", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/explorar", { status: 200, corpo: { regiao: null, emAlta: [], restaurantesEmAlta: [], pessoasParaSeguir: [] } });
    await expect(carregarExplorar(cliente, ctx, null)).resolves.toMatchObject({ region: null, trending: [] });
  });
});

describe("Explorar · busca", () => {
  it("pratos, restaurantes e pessoas do servidor; termo curto não chama a API", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/busca?q=tacac%C3%A1", {
      status: 200,
      corpo: { pratos: [card("m2")], restaurantes: [resumido("r2")], pessoas: [pessoa("caio")] },
    });
    const achado = await buscarNoExplorar(cliente, ctx, " tacacá ");
    expect([achado.dishes.map((m) => m.id), achado.restaurants.map((r) => r.restaurant.id), achado.people.map((p) => p.id)]).toEqual([
      ["m2"], ["r2"], ["caio"],
    ]);
    await expect(buscarNoExplorar(cliente, ctx, "a")).resolves.toEqual({ dishes: [], restaurants: [], people: [] });
    expect(api.chamadas).toHaveLength(1);
  });
});

describe("localização aproximada", () => {
  const gps = (extra: Partial<Gps> = {}): Gps & { pedidos: number } => {
    const falso = {
      pedidos: 0,
      permissao: async () => ({ status: "granted" as const, canAskAgain: true }),
      pedirPermissao: async () => {
        falso.pedidos++;
        return { status: "granted" as const, canAskAgain: true };
      },
      ultimaPosicao: async () => null,
      posicaoAtual: async () => ({ latitude: -2.536035, longitude: -44.268786 }),
      posicaoPrecisa: async () => ({ latitude: -2.536035, longitude: -44.268786 }),
      ...extra,
    };
    return falso;
  };

  it("com permissão: arredonda para ~1 km (2 casas) e não pede de novo", async () => {
    const falso = gps();
    await expect(obterLocalizacaoAproximada(falso)).resolves.toEqual({ lat: -2.54, lon: -44.27 });
    expect(falso.pedidos).toBe(0);
  });

  it("usa a última posição conhecida quando houver (mais rápido, sem ligar o GPS)", async () => {
    const falso = gps({ ultimaPosicao: async () => ({ latitude: -2.501, longitude: -44.2 }), posicaoAtual: async () => { throw new Error("não deveria"); } });
    await expect(obterLocalizacaoAproximada(falso)).resolves.toEqual({ lat: -2.5, lon: -44.2 });
  });

  it("ainda não perguntou: pede uma vez; negou: null (sem insistir)", async () => {
    const perguntando = gps({ permissao: async () => ({ status: "undetermined", canAskAgain: true }) });
    await expect(obterLocalizacaoAproximada(perguntando)).resolves.toEqual({ lat: -2.54, lon: -44.27 });
    expect(perguntando.pedidos).toBe(1);
    const negado = gps({ permissao: async () => ({ status: "denied", canAskAgain: false }) });
    await expect(obterLocalizacaoAproximada(negado)).resolves.toBeNull();
    expect(negado.pedidos).toBe(0);
  });

  it("qualquer falha do GPS vira null (o Explorar segue sem localização)", async () => {
    const falso = gps({ posicaoAtual: async () => { throw new Error("GPS desligado"); } });
    await expect(obterLocalizacaoAproximada(falso)).resolves.toBeNull();
  });
});
