import { ErroApi, ErroRede } from "@/data/api/http";
import { criarCanalNativo } from "@/data/auth/canal-nativo";
import { CHAVE_OPERACAO, CHAVE_REFRESH } from "@/data/auth/armazem";
import { criarSessao, SessaoEncerrada } from "@/data/auth/session";
import { criarArmazemFalso, criarFetchFalso, refreshDe, sessaoApi } from "./fake-api";

const API = "https://api.jambu.test";
const T0 = Date.parse("2026-12-01T12:00:00Z");
const EXPIRA = "2026-12-01T12:15:00Z";
const DEPOIS = Date.parse("2026-12-01T12:20:00Z");

function montar({ armazem = criarArmazemFalso(), ids = ["op-1", "op-2", "op-3"] } = {}) {
  const api = criarFetchFalso(API);
  let agora = T0;
  const fila = [...ids];
  const sessao = criarSessao({
    canal: criarCanalNativo({ apiUrl: API, fetch: api.fetch, armazem }),
    armazem,
    agora: () => agora,
    esperar: async () => {},
    novoId: () => fila.shift() ?? "op-extra",
  });
  return { api, armazem, sessao, avancar: (instante: number) => (agora = instante) };
}

const refreshes = (api: ReturnType<typeof criarFetchFalso>) =>
  api.chamadas.filter((c) => c.url.endsWith("/api/auth/refresh")).map((c) => c.corpo as { refreshToken: string; operacaoId: string });

describe("Sessao · canal nativo", () => {
  let console$: jest.SpyInstance[];
  beforeEach(() => {
    console$ = (["log", "info", "warn", "error", "debug"] as const).map((m) => jest.spyOn(console, m).mockImplementation(() => {}));
  });
  afterEach(() => {
    // Nada de auth no console: nem token, nem senha, nem e-mail.
    console$.forEach((spy) => expect(spy).not.toHaveBeenCalled());
    console$.forEach((spy) => spy.mockRestore());
  });

  it("entrar guarda só o refresh no SecureStore; o access fica em memória", async () => {
    const { api, armazem, sessao } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    await sessao.entrar("ana", "Senha-ficticia-123!");
    expect(sessao.estado()).toBe("entrou");
    expect([...armazem.dados.entries()]).toEqual([[CHAVE_REFRESH, refreshDe(1)]]);
    expect([...armazem.dados.values()].join()).not.toContain("ACESSO-1");
    expect(api.chamadas[0]?.corpo).toEqual({ identificador: "ana", senha: "Senha-ficticia-123!" });
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-1");
    expect(api.chamadas).toHaveLength(1);
  });

  it("credenciais erradas não entram", async () => {
    const { api, sessao } = montar();
    api.responder("POST /api/auth/login", { status: 401, corpo: { status: 401, codigo: "credenciais_invalidas", detail: "Credenciais inválidas." } });
    // Como no app: a tela de login só aparece depois de restaurar() decidir que não há sessão.
    await sessao.restaurar();
    await expect(sessao.entrar("ana", "errada")).rejects.toMatchObject({ status: 401, codigo: "credenciais_invalidas" });
    expect(sessao.estado()).toBe("saiu");
  });

  it("access vencido renova com o refresh guardado e troca o refresh", async () => {
    const { api, armazem, sessao, avancar } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder("POST /api/auth/refresh", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-2");
    expect(refreshes(api)).toEqual([{ refreshToken: refreshDe(1), operacaoId: "op-1" }]);
    expect(armazem.dados.get(CHAVE_REFRESH)).toBe(refreshDe(2));
    expect(armazem.dados.has(CHAVE_OPERACAO)).toBe(false);
  });

  it("access recusado pela API (401) é descartado e o próximo pedido renova", async () => {
    const { api, sessao } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder("POST /api/auth/refresh", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
    await sessao.entrar("ana", "x");
    sessao.descartarAcesso("OUTRO-TOKEN");
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-1");
    sessao.descartarAcesso("ACESSO-1");
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-2");
    expect(refreshes(api)).toHaveLength(1);
  });

  it("várias telas pedindo o token ao mesmo tempo geram uma renovação só", async () => {
    const { api, sessao, avancar } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    let liberar!: () => void;
    const pendente = new Promise<{ status: number; corpo: unknown }>((resolve) => {
      liberar = () => resolve({ status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
    });
    api.responder("POST /api/auth/refresh", pendente);
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    const pedidos = Array.from({ length: 5 }, () => sessao.tokenDeAcesso());
    liberar();
    await expect(Promise.all(pedidos)).resolves.toEqual(Array(5).fill("ACESSO-2"));
    expect(refreshes(api)).toHaveLength(1);
  });

  it("erro de rede repete com o mesmo refresh e o mesmo operacaoId", async () => {
    const { api, sessao, avancar } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder("POST /api/auth/refresh", "rede", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-2");
    expect(refreshes(api)).toEqual([
      { refreshToken: refreshDe(1), operacaoId: "op-1" },
      { refreshToken: refreshDe(1), operacaoId: "op-1" },
    ]);
  });

  it("409 renovacao_concorrente espera e repete com o mesmo operacaoId", async () => {
    const { api, sessao, avancar } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder(
      "POST /api/auth/refresh",
      { status: 409, corpo: { status: 409, codigo: "renovacao_concorrente", detail: "Aguarde a renovação em andamento." } },
      { status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") },
    );
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    await expect(sessao.tokenDeAcesso()).resolves.toBe("ACESSO-2");
    expect(refreshes(api).map((c) => c.operacaoId)).toEqual(["op-1", "op-1"]);
  });

  it("app reaberto no meio de uma renovação reaproveita o operacaoId guardado", async () => {
    const armazem = criarArmazemFalso();
    const primeira = montar({ armazem });
    primeira.api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    primeira.api.responder("POST /api/auth/refresh", "rede", "rede", "rede", "rede");
    await primeira.sessao.entrar("ana", "x");
    primeira.avancar(DEPOIS);
    await expect(primeira.sessao.tokenDeAcesso()).rejects.toBeInstanceOf(ErroRede);
    expect(armazem.dados.get(CHAVE_OPERACAO)).toBe("op-1");

    const segunda = montar({ armazem, ids: ["op-novo"] });
    segunda.api.responder("POST /api/auth/refresh", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
    await segunda.sessao.restaurar();
    expect(segunda.sessao.estado()).toBe("entrou");
    expect(segunda.api.chamadas).toHaveLength(0);
    await expect(segunda.sessao.tokenDeAcesso()).resolves.toBe("ACESSO-2");
    expect(refreshes(segunda.api)).toEqual([{ refreshToken: refreshDe(1), operacaoId: "op-1" }]);
  });

  it("refresh recusado (401) encerra a sessão e volta ao login", async () => {
    const { api, armazem, sessao, avancar } = montar();
    const avisos: string[] = [];
    sessao.assinar(() => avisos.push(`${sessao.estado()}:${sessao.motivo() ?? ""}`));
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder("POST /api/auth/refresh", { status: 401, corpo: { status: 401, codigo: "refresh_invalido", detail: "Entre novamente para continuar." } });
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    await expect(sessao.tokenDeAcesso()).rejects.toBeInstanceOf(SessaoEncerrada);
    expect(sessao.estado()).toBe("saiu");
    expect(sessao.motivo()).toBe("expirou");
    expect(armazem.dados.size).toBe(0);
    expect(avisos).toEqual(["entrou:", "saiu:expirou"]);
  });

  it("sair apaga tudo mesmo com a rede caída", async () => {
    const { api, armazem, sessao } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    api.responder("POST /api/auth/logout", "rede");
    await sessao.entrar("ana", "x");
    await sessao.sair();
    expect(api.chamadas.at(-1)?.corpo).toEqual({ refreshToken: refreshDe(1) });
    expect(armazem.dados.size).toBe(0);
    expect(sessao.estado()).toBe("saiu");
    expect(sessao.motivo()).toBeNull();
    await expect(sessao.tokenDeAcesso()).rejects.toBeInstanceOf(SessaoEncerrada);
  });

  it("sair no meio de uma renovação não deixa a renovação gravar o refresh de volta", async () => {
    const { api, armazem, sessao, avancar } = montar();
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    let liberar!: () => void;
    api.responder(
      "POST /api/auth/refresh",
      new Promise((resolve) => {
        liberar = () => resolve({ status: 200, corpo: sessaoApi(2, "2026-12-01T12:35:00Z") });
      }),
    );
    api.responder("POST /api/auth/logout", "rede");
    await sessao.entrar("ana", "x");
    avancar(DEPOIS);
    const pedido = sessao.tokenDeAcesso();
    await sessao.sair();
    liberar();
    await expect(pedido).rejects.toBeInstanceOf(SessaoEncerrada);
    // Nada sobra no aparelho: na próxima abertura, quem saiu continua fora.
    expect(armazem.dados.size).toBe(0);
    expect(sessao.estado()).toBe("saiu");
  });

  it("restaurar sem refresh guardado fica fora; com refresh entra sem chamar a API", async () => {
    const vazio = montar();
    await vazio.sessao.restaurar();
    expect(vazio.sessao.estado()).toBe("saiu");
    const armazem = criarArmazemFalso();
    armazem.dados.set(CHAVE_REFRESH, refreshDe(1));
    const comRefresh = montar({ armazem });
    expect(comRefresh.sessao.estado()).toBe("carregando");
    await comRefresh.sessao.restaurar();
    expect(comRefresh.sessao.estado()).toBe("entrou");
    expect(comRefresh.api.chamadas).toHaveLength(0);
  });

  it("cadastrar cria a conta e já entra", async () => {
    const { api, sessao } = montar();
    api.responder("POST /api/auth/cadastro", { status: 201, corpo: { id: "user-1", username: "ana", email: "ana@example.test", nome: "Ana", bio: "" } });
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    await sessao.cadastrar({ nome: "Ana", username: "@ana", email: "ana@example.test", senha: "Senha-ficticia-123!" });
    expect(api.chamadas[0]?.corpo).toEqual({ username: "ana", email: "ana@example.test", nome: "Ana", senha: "Senha-ficticia-123!" });
    expect(api.chamadas[1]?.corpo).toEqual({ identificador: "ana", senha: "Senha-ficticia-123!" });
    expect(sessao.estado()).toBe("entrou");
  });

  it("cadastro repetido devolve o 409 da API", async () => {
    const { api, sessao } = montar();
    api.responder("POST /api/auth/cadastro", { status: 409, corpo: { status: 409, codigo: "conflito", detail: "Os dados conflitam." } });
    // Como no app: a tela de login só aparece depois de restaurar() decidir que não há sessão.
    await sessao.restaurar();
    await expect(sessao.cadastrar({ nome: "Ana", username: "ana", email: "a@b.co", senha: "x".repeat(12) })).rejects.toBeInstanceOf(ErroApi);
    expect(sessao.estado()).toBe("saiu");
  });
});
