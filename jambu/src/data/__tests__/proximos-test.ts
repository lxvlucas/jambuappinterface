import { criarCliente } from "@/data/api/cliente";
import { buscarProximos } from "@/data/api/proximos";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";

const resumo = (id: string, nome: string) => ({
  id, nome, bairro: "Calhau", endereco: null, latitude: -2.5, longitude: -44.2, categoria: "BAR",
  origem: "USUARIO", situacao: "ATIVO", googlePlaceId: null, overtureId: null, atribuicaoCatalogo: null, versao: 0,
});

describe("perto de mim · Você está aqui?", () => {
  it("manda o ponto só no corpo e devolve no máximo 3, na ordem da API", async () => {
    const api = criarFetchFalso(API);
    const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
    const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
    api.responder("POST /api/restaurantes/proximos", {
      status: 200,
      corpo: { itens: ["a", "b", "c", "d"].map((id, i) => ({ restaurante: resumo(id, `Lugar ${id}`), distanciaMetros: 20 * i })) },
    });

    const lugares = await buscarProximos(cliente, { latitude: -2.53051, longitude: -44.30219 });

    expect(lugares.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(lugares[0]).toEqual({ id: "a", name: "Lugar a", category: "Bar", location: "Calhau" });
    expect(api.chamadas[0]?.url).toBe(`${API}/api/restaurantes/proximos`);
    expect(api.chamadas[0]?.corpo).toEqual({ latitude: -2.53051, longitude: -44.30219 });
  });
});
