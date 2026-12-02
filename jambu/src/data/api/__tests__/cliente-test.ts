import { z } from "zod";
import { criarCliente } from "@/data/api/cliente";
import { ErroApi, ErroRede } from "@/data/api/http";
import { criarCanalNativo } from "@/data/auth/canal-nativo";
import { criarSessao, SessaoEncerrada } from "@/data/auth/session";
import { criarArmazemFalso, criarFetchFalso, sessaoApi } from "@/data/auth/__tests__/fake-api";

const API = "https://api.jambu.test";
const EXPIRA = "2026-12-01T12:15:00Z";
const ok = z.object({ ok: z.boolean() });

async function montar({ entrar = true } = {}) {
  const api = criarFetchFalso(API);
  const armazem = criarArmazemFalso();
  const sessao = criarSessao({
    canal: criarCanalNativo({ apiUrl: API, fetch: api.fetch, armazem }),
    armazem,
    agora: () => Date.parse("2026-12-01T12:00:00Z"),
    esperar: async () => {},
    novoId: () => "op-1",
  });
  if (entrar) {
    api.responder("POST /api/auth/login", { status: 200, corpo: sessaoApi(1, EXPIRA) });
    await sessao.entrar("ana", "x");
  } else {
    await sessao.restaurar();
  }
  const esperas: number[] = [];
  const cliente = criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async (ms) => void esperas.push(ms) });
  const chamadasApi = () => api.chamadas.filter((c) => !c.url.includes("/api/auth/"));
  return { api, sessao, cliente, esperas, chamadasApi };
}

describe("cliente da API · chamarApi", () => {
  it("só aceita caminho relativo /api/...: o token nunca vai para outro endereço", async () => {
    const { cliente, chamadasApi } = await montar();
    for (const caminho of ["https://evil.test/api/x", "//evil.test/api/x", "/actuator/health", "api/x", "/api/../x"]) {
      await expect(cliente.ler(caminho, ok)).rejects.toThrow("caminho");
    }
    expect(chamadasApi()).toHaveLength(0);
  });

  it("manda o Bearer da sessão e devolve o corpo validado pelo Zod", async () => {
    const { api, cliente, chamadasApi } = await montar();
    api.responder("GET /api/feed", { status: 200, corpo: { ok: true, extra: "ignorado" } });
    await expect(cliente.ler("/api/feed", ok)).resolves.toEqual({ ok: true });
    expect(chamadasApi()[0]?.headers.Authorization).toBe("Bearer ACESSO-1");
  });

  it("resposta fora do contrato vira erro, sem mostrar o corpo", async () => {
    const { api, cliente } = await montar();
    api.responder("GET /api/feed", { status: 200, corpo: { ok: "sim" } });
    await expect(cliente.ler("/api/feed", ok)).rejects.toMatchObject({ codigo: "resposta_invalida" });
  });

  it("401 descarta o access, renova uma vez e repete com o token novo", async () => {
    const { api, cliente, chamadasApi } = await montar();
    api.responder("GET /api/feed", { status: 401, corpo: { status: 401, codigo: "sessao_invalida" } }, { status: 200, corpo: { ok: true } });
    api.responder("POST /api/auth/refresh", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:30:00Z") });
    await expect(cliente.ler("/api/feed", ok)).resolves.toEqual({ ok: true });
    expect(chamadasApi().map((c) => c.headers.Authorization)).toEqual(["Bearer ACESSO-1", "Bearer ACESSO-2"]);
  });

  it("401 depois da renovação não entra em laço: devolve o erro", async () => {
    const { api, cliente, chamadasApi } = await montar();
    const negado = { status: 401, corpo: { status: 401, codigo: "sessao_invalida" } };
    api.responder("GET /api/feed", negado, negado);
    api.responder("POST /api/auth/refresh", { status: 200, corpo: sessaoApi(2, "2026-12-01T12:30:00Z") });
    await expect(cliente.ler("/api/feed", ok)).rejects.toMatchObject({ status: 401 });
    expect(chamadasApi()).toHaveLength(2);
  });

  it("sem sessão não chama a API: SessaoEncerrada leva ao login", async () => {
    const { cliente, chamadasApi } = await montar({ entrar: false });
    await expect(cliente.ler("/api/feed", ok)).rejects.toBeInstanceOf(SessaoEncerrada);
    expect(chamadasApi()).toHaveLength(0);
  });

  it("leitura repete enquanto o Render acorda (rede caída, 502/503), com espera crescente", async () => {
    const { api, cliente, esperas } = await montar();
    api.responder("GET /api/feed", "rede", { status: 503 }, { status: 502 }, { status: 200, corpo: { ok: true } });
    await expect(cliente.ler("/api/feed", ok)).resolves.toEqual({ ok: true });
    expect(esperas).toHaveLength(3);
    expect(esperas[0]!).toBeLessThan(esperas[1]!);
    expect(esperas[1]!).toBeLessThan(esperas[2]!);
  });

  it("leitura desiste depois de ~2 min de espera e devolve o último erro", async () => {
    const { api, cliente, esperas } = await montar();
    api.responder("GET /api/feed", ...Array.from({ length: 20 }, () => "rede" as const));
    await expect(cliente.ler("/api/feed", ok)).rejects.toBeInstanceOf(ErroRede);
    const total = esperas.reduce((soma, ms) => soma + ms, 0);
    expect(total).toBeGreaterThanOrEqual(110_000);
    expect(total).toBeLessThanOrEqual(130_000);
  });

  it("leitura não repete erro do pedido (4xx)", async () => {
    const { api, cliente, chamadasApi } = await montar();
    api.responder("GET /api/meals/x", { status: 404, corpo: { status: 404, detail: "Não encontrado." } });
    await expect(cliente.ler("/api/meals/x", ok)).rejects.toBeInstanceOf(ErroApi);
    expect(chamadasApi()).toHaveLength(1);
  });

  it("escrita não repete sozinha: quem chama decide (com a mesma Idempotency-Key)", async () => {
    const { api, cliente, chamadasApi } = await montar();
    api.responder("POST /api/meals/m1/comentarios", "rede");
    await expect(
      cliente.escrever("/api/meals/m1/comentarios", { metodo: "POST", corpo: { texto: "Oi" }, headers: { "Idempotency-Key": "k1" } }),
    ).rejects.toBeInstanceOf(ErroRede);
    expect(chamadasApi()).toHaveLength(1);
    expect(chamadasApi()[0]).toMatchObject({ metodo: "POST", corpo: { texto: "Oi" } });
    expect(chamadasApi()[0]?.headers["Idempotency-Key"]).toBe("k1");
  });

  it("escrita sem corpo de resposta (204) resolve sem schema", async () => {
    const { api, cliente } = await montar();
    api.responder("PUT /api/meals/m1/curtida", { status: 204 });
    await expect(cliente.escrever("/api/meals/m1/curtida", { metodo: "PUT" })).resolves.toBeUndefined();
  });
});
