// Apoio dos testes de autenticação: fetch e armazenamento falsos (nada de rede nem de SecureStore).
import type { Armazem } from "@/data/auth/armazem";

export type Chamada = { url: string; metodo: string; corpo: unknown; headers: Record<string, string>; credentials?: string };
type Resposta = { status: number; corpo?: unknown } | "rede" | Promise<{ status: number; corpo?: unknown }>;

/** fetch falso: cada chamada consome a próxima resposta da fila daquela rota (método + caminho). */
export function criarFetchFalso(apiUrl: string) {
  const filas = new Map<string, Resposta[]>();
  const chamadas: Chamada[] = [];
  const responder = (rota: string, ...respostas: Resposta[]) => {
    filas.set(rota, [...(filas.get(rota) ?? []), ...respostas]);
  };
  const fetchFalso = async (url: string, init: RequestInit = {}): Promise<Response> => {
    const metodo = init.method ?? "GET";
    const caminho = url.replace(apiUrl, "");
    const headers = Object.fromEntries(Object.entries((init.headers ?? {}) as Record<string, string>));
    chamadas.push({
      url,
      metodo,
      corpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
      headers,
      credentials: init.credentials,
    });
    const fila = filas.get(`${metodo} ${caminho}`) ?? [];
    const proxima = fila.shift();
    if (proxima === undefined) throw new Error(`sem resposta preparada para ${metodo} ${caminho}`);
    if (proxima === "rede") throw new TypeError("Network request failed");
    const { status, corpo } = await proxima;
    return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
      status,
      headers: { "Content-Type": corpo === undefined ? "text/plain" : "application/json" },
    });
  };
  return { fetch: fetchFalso as unknown as typeof fetch, responder, chamadas };
}

export function criarArmazemFalso(): Armazem & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  return {
    dados,
    ler: async (chave) => dados.get(chave) ?? null,
    gravar: async (chave, valor) => {
      dados.set(chave, valor);
    },
    apagar: async (chave) => {
      dados.delete(chave);
    },
  };
}

const refresh = (letra: string) => letra.repeat(43);

/** Resposta de login/refresh do canal nativo (SessaoResponse). */
export const sessaoApi = (n: number, expiraEm: string) => ({
  token: `ACESSO-${n}`,
  expiraEm,
  refreshToken: refresh(String.fromCharCode(64 + n)),
  sessaoId: "sessao-1",
  expiraSessaoEm: "2027-01-01T00:00:00Z",
});
export const refreshDe = (n: number) => refresh(String.fromCharCode(64 + n));
