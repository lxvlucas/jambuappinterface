import { criarCanalWeb } from "@/data/auth/canal-web";
import { criarFetchFalso } from "./fake-api";

const API = "https://api.jambu.test";
const csrf = { status: 200, corpo: { token: "csrf-1", headerName: "X-XSRF-TOKEN" } };
const acesso = { status: 200, corpo: { token: "ACESSO-1", expiraEm: "2026-12-01T12:15:00Z", sessaoId: "s-1", expiraSessaoEm: "2027-01-01T00:00:00Z" } };

function montar() {
  const api = criarFetchFalso(API);
  const marcas = new Map<string, string>();
  const canal = criarCanalWeb({
    apiUrl: API,
    fetch: api.fetch,
    marcador: {
      ler: async (k) => marcas.get(k) ?? null,
      gravar: async (k, v) => {
        marcas.set(k, v);
      },
      apagar: async (k) => {
        marcas.delete(k);
      },
    },
  });
  return { api, canal, marcas };
}

describe("canal web · cookie HttpOnly + CSRF", () => {
  it("entrar busca o CSRF antes e manda cookie e header; o refresh nunca passa pelo JS", async () => {
    const { api, canal, marcas } = montar();
    api.responder("GET /api/auth/web/csrf", csrf);
    api.responder("POST /api/auth/web/login", acesso);
    await expect(canal.login("ana", "senha")).resolves.toEqual({ token: "ACESSO-1", expiraEm: "2026-12-01T12:15:00Z" });
    const [pegaCsrf, login] = api.chamadas;
    expect(pegaCsrf).toMatchObject({ metodo: "GET", credentials: "include" });
    expect(login).toMatchObject({ metodo: "POST", credentials: "include", corpo: { identificador: "ana", senha: "senha" } });
    expect(login?.headers["X-XSRF-TOKEN"]).toBe("csrf-1");
    // Só uma marca de "há sessão", sem segredo nenhum.
    expect([...marcas.values()]).toEqual(["1"]);
    await expect(canal.temSessaoGuardada()).resolves.toBe(true);
  });

  it("renovar manda só o operacaoId (o refresh vai no cookie)", async () => {
    const { api, canal } = montar();
    api.responder("GET /api/auth/web/csrf", csrf);
    api.responder("POST /api/auth/web/refresh", acesso);
    await canal.refresh("op-1");
    expect(api.chamadas[1]).toMatchObject({ credentials: "include", corpo: { operacaoId: "op-1" } });
    expect(api.chamadas[1]?.headers["X-XSRF-TOKEN"]).toBe("csrf-1");
  });

  it("sair revoga no servidor e esquece a marca", async () => {
    const { api, canal, marcas } = montar();
    marcas.set("jambu.web.sessao", "1");
    api.responder("GET /api/auth/web/csrf", csrf);
    api.responder("POST /api/auth/web/logout", { status: 204 });
    await canal.logout();
    await canal.esquecer();
    expect(api.chamadas.map((c) => `${c.metodo} ${c.url.replace(API, "")}`)).toEqual(["GET /api/auth/web/csrf", "POST /api/auth/web/logout"]);
    expect(marcas.size).toBe(0);
  });
});
