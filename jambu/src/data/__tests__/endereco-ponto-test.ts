import { criarCliente } from "@/data/api/cliente";
import { buscarEnderecoDoPonto } from "@/data/api/endereco-ponto";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";
const ROTA = "POST /api/restaurantes/enderecos";
const PONTO = { latitude: -2.4931, longitude: -44.2468 };

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  return { api, cliente: criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} }) };
}

describe("buscarEnderecoDoPonto", () => {
  test("manda o ponto só no corpo e devolve o endereço com a atribuição", async () => {
    const { api, cliente } = montar();
    api.responder(ROTA, {
      status: 200,
      corpo: { endereco: "Av. Litorânea, 8 - Quintas do Calhau", estado: "DISPONIVEL", atribuicao: "Google Maps" },
    });

    await expect(buscarEnderecoDoPonto(cliente, PONTO)).resolves.toEqual({
      texto: "Av. Litorânea, 8 - Quintas do Calhau",
      atribuicao: "Google Maps",
    });
    expect(api.chamadas[0]?.corpo).toEqual(PONTO);
  });

  test("sem endereço (limite, fora da área, Google fora do ar): nada a mostrar, sem erro", async () => {
    const { api, cliente } = montar();
    api.responder(ROTA, { status: 200, corpo: { endereco: null, estado: "AGUARDE", atribuicao: null } });

    await expect(buscarEnderecoDoPonto(cliente, PONTO)).resolves.toEqual({ texto: null, atribuicao: null });
  });

  test("endereço sem atribuição não é mostrado (os termos do Google exigem a atribuição)", async () => {
    const { api, cliente } = montar();
    api.responder(ROTA, { status: 200, corpo: { endereco: "Av. Litorânea", estado: "DISPONIVEL", atribuicao: null } });

    await expect(buscarEnderecoDoPonto(cliente, PONTO)).resolves.toEqual({ texto: null, atribuicao: null });
  });

  test("erro do servidor continua erro (a tela esconde a linha)", async () => {
    const { api, cliente } = montar();
    api.responder(ROTA, { status: 500, corpo: { status: 500, codigo: "erro_interno", detail: "x" } });

    await expect(buscarEnderecoDoPonto(cliente, PONTO)).rejects.toMatchObject({ codigo: "erro_interno" });
  });
});
