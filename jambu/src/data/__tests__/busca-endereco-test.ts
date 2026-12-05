import { criarCliente } from "@/data/api/cliente";
import { BuscaAguarde, buscarSugestoesEndereco, localizarEndereco } from "@/data/api/busca-endereco";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";
const SUGESTOES = "POST /api/restaurantes/enderecos/sugestoes";
const LOCAIS = "POST /api/restaurantes/enderecos/locais";
const TOKEN = "3f0c2b9e-5b1a-4f8e-9d2c-7a6b5c4d3e2f";

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  return { api, cliente: criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} }) };
}

describe("buscarSugestoesEndereco", () => {
  test("manda o termo e o token só no corpo e devolve as sugestões com a atribuição", async () => {
    const { api, cliente } = montar();
    api.responder(SUGESTOES, {
      status: 200,
      corpo: {
        sugestoes: [{ googlePlaceId: "ChIJ_rua", principal: "Avenida Litorânea", secundario: "Calhau, São Luís" }],
        estado: "DISPONIVEL",
        atribuicao: "Google Maps",
      },
    });

    await expect(buscarSugestoesEndereco(cliente, "litoranea", TOKEN)).resolves.toEqual({
      sugestoes: [{ id: "ChIJ_rua", principal: "Avenida Litorânea", secundario: "Calhau, São Luís" }],
      estado: "DISPONIVEL",
      atribuicao: "Google Maps",
    });
    expect(api.chamadas[0]?.corpo).toEqual({ termo: "litoranea", tokenSessao: TOKEN });
  });

  test("digitou rápido demais (AGUARDE): erro próprio, para a busca tentar de novo em seguida", async () => {
    const { api, cliente } = montar();
    api.responder(SUGESTOES, { status: 200, corpo: { sugestoes: [], estado: "AGUARDE", atribuicao: null } });

    await expect(buscarSugestoesEndereco(cliente, "litoranea", TOKEN)).rejects.toBeInstanceOf(BuscaAguarde);
  });

  test("sugestões sem atribuição não aparecem (os termos do Google exigem a atribuição)", async () => {
    const { api, cliente } = montar();
    api.responder(SUGESTOES, {
      status: 200,
      corpo: { sugestoes: [{ googlePlaceId: "ChIJ_rua", principal: "Rua", secundario: null }], estado: "DISPONIVEL", atribuicao: null },
    });

    await expect(buscarSugestoesEndereco(cliente, "litoranea", TOKEN)).resolves.toEqual({
      sugestoes: [],
      estado: "DISPONIVEL",
      atribuicao: null,
    });
  });
});

describe("localizarEndereco", () => {
  test("devolve o ponto do lugar escolhido (só para mover o mapa)", async () => {
    const { api, cliente } = montar();
    api.responder(LOCAIS, { status: 200, corpo: { latitude: -2.4931, longitude: -44.2468, estado: "DISPONIVEL" } });

    await expect(localizarEndereco(cliente, "ChIJ_rua", TOKEN)).resolves.toEqual({ latitude: -2.4931, longitude: -44.2468 });
    expect(api.chamadas[0]?.corpo).toEqual({ googlePlaceId: "ChIJ_rua", tokenSessao: TOKEN });
  });

  test("escolheu no mesmo segundo da última busca (AGUARDE): erro próprio, para tentar de novo", async () => {
    const { api, cliente } = montar();
    api.responder(LOCAIS, { status: 200, corpo: { latitude: null, longitude: null, estado: "AGUARDE" } });

    await expect(localizarEndereco(cliente, "ChIJ_rua", TOKEN)).rejects.toBeInstanceOf(BuscaAguarde);
  });

  test("fora da área ou Google fora do ar: sem ponto (a pessoa arrasta o mapa)", async () => {
    const { api, cliente } = montar();
    api.responder(LOCAIS, { status: 200, corpo: { latitude: null, longitude: null, estado: "FORA_DA_AREA" } });

    await expect(localizarEndereco(cliente, "ChIJ_longe", TOKEN)).resolves.toBeNull();
  });
});
