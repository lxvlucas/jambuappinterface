// Canal do navegador: /api/auth/web/* com o refresh em cookie HttpOnly (Secure, SameSite=Strict) que o JS
// nunca lê. Cada POST leva o token CSRF (GET /api/auth/web/csrf) no header que a API indicar.
// Só funciona com app e API no mesmo site (ex.: app.jambu.com e api.jambu.com): ver sessoes-persistentes.md.
import { z } from "zod";
import { requisicao } from "@/data/api/http";
import type { components } from "@/data/api/schema";
import type { Armazem } from "./armazem";
import { cadastrarConta, type Acesso, type CanalAuth } from "./canal";

const acessoWebSchema = z.object({
  token: z.string(),
  expiraEm: z.string(),
  sessaoId: z.string(),
  expiraSessaoEm: z.string(),
}) satisfies z.ZodType<components["schemas"]["AcessoWebResponse"]>;
const csrfSchema = z.object({ token: z.string(), headerName: z.string() });

/** Marca sem segredo de que há sessão (o cookie é invisível ao JS): decide se vale tentar restaurar. */
const MARCA = "jambu.web.sessao";

type Config = { apiUrl: string; fetch: typeof fetch; marcador: Armazem };

export function criarCanalWeb({ apiUrl, fetch: fetchFn, marcador }: Config): CanalAuth {
  const post = async (caminho: string, corpo?: unknown) => {
    const csrf = csrfSchema.parse(await requisicao(fetchFn, `${apiUrl}/api/auth/web/csrf`, { credentials: "include" }));
    return requisicao(fetchFn, `${apiUrl}${caminho}`, {
      metodo: "POST",
      corpo,
      credentials: "include",
      headers: { [csrf.headerName]: csrf.token },
    });
  };
  const acesso = async (json: unknown): Promise<Acesso> => {
    const resposta = acessoWebSchema.parse(json);
    await marcador.gravar(MARCA, "1");
    return { token: resposta.token, expiraEm: resposta.expiraEm };
  };
  return {
    cadastrar: (dados) => cadastrarConta(fetchFn, apiUrl, dados),
    login: async (identificador, senha) => acesso(await post("/api/auth/web/login", { identificador, senha })),
    refresh: async (operacaoId) => acesso(await post("/api/auth/web/refresh", { operacaoId })),
    logout: async () => {
      await post("/api/auth/web/logout");
    },
    temSessaoGuardada: async () => (await marcador.ler(MARCA)) !== null,
    esquecer: () => marcador.apagar(MARCA),
  };
}
