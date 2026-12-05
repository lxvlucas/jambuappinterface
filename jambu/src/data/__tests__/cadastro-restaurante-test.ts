import { criarCliente } from "@/data/api/cliente";
import {
  criarCadastrador,
  mensagemErroCadastro,
  selecionarSugestaoGoogle,
  type NovoRestaurante,
} from "@/data/api/cadastro-restaurante";
import { ErroApi, ErroRede } from "@/data/api/http";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";
const ROTA = "POST /api/restaurantes/cadastros";

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} });
  let n = 0;
  const novaChave = jest.fn(() => `k${++n}`);
  return { api, cadastrador: criarCadastrador(cliente, novaChave), novaChave };
}

const resumo = (id: string, nome: string, bairro: string | null = "Renascença") => ({
  id, nome, bairro, endereco: null, latitude: -2.5, longitude: -44.3, categoria: "RESTAURANTE",
  origem: "USUARIO", situacao: "PROVISORIO", googlePlaceId: null, overtureId: null, atribuicaoCatalogo: null, versao: 0,
});

const restaurante = (id: string, nome: string) => ({
  id, googlePlaceId: "gp1", nome, bairro: "Calhau", endereco: null, dadosExternosDisponiveis: false, origem: "OVERTURE",
  googleMapsUri: null, atribuicoes: [], atribuicaoGoogleMaps: null, notaMedia: null, quantidadeAvaliacoes: 0,
  quantidadePratos: 0, situacao: "PROVISORIO", latitude: -2.5, longitude: -44.3, categoria: "RESTAURANTE",
  overtureId: null, atribuicaoCatalogo: null, versao: 0, ultimaAvaliacaoEm: null, salvoPorMim: false,
});

const AKA: NovoRestaurante = { nome: "Aka", latitude: -2.5, longitude: -44.3, categoria: "RESTAURANTE" };

describe("criarCadastrador", () => {
  test("CRIADO devolve o restaurante e manda a chave", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    const resultado = await cadastrador.cadastrar(AKA);

    expect(resultado).toEqual({
      tipo: "pronto",
      restaurant: { id: "r9", name: "Aka", category: expect.any(String), location: "Renascença" },
    });
    expect(api.chamadas[0]?.headers["Idempotency-Key"]).toBe("k1");
    expect(api.chamadas[0]?.corpo).toEqual({
      nome: "Aka", latitude: -2.5, longitude: -44.3, categoria: "RESTAURANTE", distintosConfirmados: [],
    });
  });

  test("REUTILIZADO também é pronto", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "REUTILIZADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    const resultado = await cadastrador.cadastrar(AKA);

    expect(resultado.tipo).toBe("pronto");
  });

  test("CONFIRMAR_DUPLICATAS lista os parecidos e criar mesmo assim repete a chave", async () => {
    const { api, cadastrador } = montar();
    api.responder(
      ROTA,
      {
        status: 200,
        corpo: {
          situacao: "CONFIRMAR_DUPLICATAS",
          restaurante: null,
          candidatos: [{ restaurante: resumo("d1", "Aka Sushi Bar"), distanciaMetros: 80, similaridade: 0.6 }],
        },
      },
      { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } },
    );

    const primeira = await cadastrador.cadastrar(AKA);
    expect(primeira).toEqual({
      tipo: "parecidos",
      parecidos: [{ restaurant: expect.objectContaining({ id: "d1", name: "Aka Sushi Bar" }), distanciaMetros: 80 }],
    });

    const segunda = await cadastrador.cadastrar(AKA, ["d1"]);
    expect(segunda.tipo).toBe("pronto");
    expect(api.chamadas[1]?.headers["Idempotency-Key"]).toBe("k1");
    expect(api.chamadas[1]?.corpo).toEqual(expect.objectContaining({ distintosConfirmados: ["d1"] }));
  });

  test("nova tentativa depois de erro de rede usa a mesma chave", async () => {
    const { api, cadastrador, novaChave } = montar();
    api.responder(ROTA, "rede", { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    await expect(cadastrador.cadastrar(AKA)).rejects.toBeInstanceOf(Error);
    await cadastrador.cadastrar(AKA);

    expect(api.chamadas.map((c) => c.headers["Idempotency-Key"])).toEqual(["k1", "k1"]);
    expect(novaChave).toHaveBeenCalledTimes(1);
  });

  test("CRIADO_SEM_GOOGLE também é pronto", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO_SEM_GOOGLE", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    expect((await cadastrador.cadastrar(AKA)).tipo).toBe("pronto");
  });

  test("situação desconhecida sem restaurante é resposta inválida, não lista vazia", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "OUTRA", restaurante: null, candidatos: [] } });

    await expect(cadastrador.cadastrar(AKA)).rejects.toMatchObject({ codigo: "resposta_invalida" });
  });

  test("manda o nome sem espaços nas pontas", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    await cadastrador.cadastrar({ ...AKA, nome: "  Aka  " });

    expect(api.chamadas[0]?.corpo).toEqual(expect.objectContaining({ nome: "Aka" }));
  });

  test("dados diferentes geram chave nova", async () => {
    const { api, cadastrador } = montar();
    api.responder(
      ROTA,
      {
        status: 200,
        corpo: {
          situacao: "CONFIRMAR_DUPLICATAS",
          restaurante: null,
          candidatos: [{ restaurante: resumo("d1", "Aka Sushi Bar"), distanciaMetros: 80, similaridade: 0.6 }],
        },
      },
      { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka Bistrô"), candidatos: [] } },
    );

    await cadastrador.cadastrar(AKA);
    await cadastrador.cadastrar({ ...AKA, nome: "Aka Bistrô" });

    expect(api.chamadas[1]?.headers["Idempotency-Key"]).toBe("k2");
  });
});

describe("cadastro ligado a uma sugestão do Google", () => {
  test("manda o placeId e o token da busca (a API valida e guarda só o id)", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    await cadastrador.cadastrar({ ...AKA, googlePlaceId: "gp1", tokenSessao: "s1" });

    expect(api.chamadas[0]?.corpo).toEqual(expect.objectContaining({ googlePlaceId: "gp1", tokenSessao: "s1" }));
  });

  test("outro lugar do Google é outro pedido: chave nova", async () => {
    const { api, cadastrador } = montar();
    const criado = { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } };
    api.responder(ROTA, criado, criado);

    await cadastrador.cadastrar({ ...AKA, googlePlaceId: "gp1", tokenSessao: "s1" });
    await cadastrador.cadastrar({ ...AKA, googlePlaceId: "gp2", tokenSessao: "s1" });

    expect(api.chamadas.map((c) => c.headers["Idempotency-Key"])).toEqual(["k1", "k2"]);
  });

  // E5: com o endereço do Google, o ponto vem de lá (a API consulta); o app manda só a origem.
  test("googleSemPontoMandaSoAOrigem", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    await cadastrador.cadastrar({ nome: "Aka", categoria: "RESTAURANTE", googlePlaceId: "gp1", tokenSessao: "s1", origemPonto: "GOOGLE" });

    expect(api.chamadas[0]?.corpo).toEqual({
      nome: "Aka", categoria: "RESTAURANTE", googlePlaceId: "gp1", tokenSessao: "s1", origemPonto: "GOOGLE",
      distintosConfirmados: [],
    });
  });

  test("aparelhoMandaOPonto", async () => {
    const { api, cadastrador } = montar();
    api.responder(ROTA, { status: 200, corpo: { situacao: "CRIADO", restaurante: resumo("r9", "Aka"), candidatos: [] } });

    await cadastrador.cadastrar({ ...AKA, googlePlaceId: "gp1", tokenSessao: "s1", origemPonto: "APARELHO" });

    expect(api.chamadas[0]?.corpo).toEqual(
      expect.objectContaining({ latitude: -2.5, longitude: -44.3, origemPonto: "APARELHO" }),
    );
  });
});

describe("selecionarSugestaoGoogle", () => {
  const SEL = "POST /api/restaurantes/selecoes";
  const sugestao = { googlePlaceId: "gp1", tokenSessao: "s1", textoBusca: "aka" };

  function cliente() {
    const api = criarFetchFalso(API);
    const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
    return { api, cliente: criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} }) };
  }

  test("lugar que já existe no Jambu (ou casou com o Overture): pronto", async () => {
    const { api, cliente: c } = cliente();
    api.responder(SEL, { status: 200, corpo: restaurante("r7", "Aka Sushi") });

    await expect(selecionarSugestaoGoogle(c, sugestao)).resolves.toEqual({
      tipo: "pronto",
      restaurant: expect.objectContaining({ id: "r7", name: "Aka Sushi" }),
    });
    expect(api.chamadas[0]?.corpo).toEqual({ googlePlaceId: "gp1", tokenSessao: "s1", textoBusca: "aka" });
  });

  test("lugar novo: a pessoa precisa cadastrar (422 cadastro_necessario)", async () => {
    const { api, cliente: c } = cliente();
    api.responder(SEL, { status: 422, corpo: { status: 422, codigo: "cadastro_necessario", detail: "Informe nome…" } });

    await expect(selecionarSugestaoGoogle(c, sugestao)).resolves.toEqual({ tipo: "cadastrar" });
  });

  test("outro erro continua erro", async () => {
    const { api, cliente: c } = cliente();
    api.responder(SEL, { status: 500, corpo: { status: 500, codigo: "erro_interno", detail: "x" } });

    await expect(selecionarSugestaoGoogle(c, sugestao)).rejects.toMatchObject({ codigo: "erro_interno" });
  });
});

describe("mensagemErroCadastro", () => {
  test("pino fora da Grande São Luís", () => {
    expect(mensagemErroCadastro(new ErroApi(422, "fora_da_area", "x"))).toBe("O Jambu ainda está só na Grande São Luís.");
  });

  test("limite de cadastros do dia usa o texto da API (o limite é configurável lá)", () => {
    const texto = "Você já adicionou 7 lugares hoje. Tente de novo amanhã.";
    expect(mensagemErroCadastro(new ErroApi(429, "limite_cadastros", texto))).toBe(texto);
  });

  test("pontoIndisponivelTemMensagemPropria", () => {
    expect(mensagemErroCadastro(new ErroApi(503, "ponto_indisponivel", "x"))).toBe(
      "Não foi possível confirmar o endereço do Google. Use “Estou no restaurante agora” ou mude o endereço.",
    );
  });

  test("sem rede", () => {
    expect(mensagemErroCadastro(new ErroRede())).toBe("Sem conexão. Tente de novo.");
  });

  test("qualquer outro erro", () => {
    expect(mensagemErroCadastro(new Error("x"))).toBe("Não foi possível adicionar o restaurante. Tente de novo.");
  });
});
