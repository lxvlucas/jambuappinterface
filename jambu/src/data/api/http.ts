// Uma requisição à API: tempo limite, JSON e erros tipados. Sem retry aqui (quem chama decide).
// Nunca registra no console: corpo e cabeçalhos podem ter token, senha ou e-mail.
import { problemSchema } from "./schemas";

/**
 * O Render (plano gratuito) dorme sem tráfego: acordar a API pode passar de 90 s (medido em 01/12 contra a
 * API publicada). O limite cobre o pior caso sem deixar a tela presa para sempre.
 */
export const TEMPO_LIMITE_PADRAO_MS = 150_000;

/**
 * Cutucão para a API acordar enquanto a pessoa ainda está na tela (ao abrir o app). Não espera a resposta
 * e ignora falha: é só para o 1º envio de verdade não pagar o cold start inteiro.
 */
export function acordarApi(fetchFn: typeof fetch, apiUrl: string): void {
  fetchFn(`${apiUrl}/actuator/health`).catch(() => {});
}

/** A API respondeu com erro (ProblemDetail). `codigo` é o motivo estável (ex.: "credenciais_invalidas"). */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string | null,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroApi";
  }
}

/** Não houve resposta: sem rede, servidor fora do ar ou tempo limite. */
export class ErroRede extends Error {
  constructor(mensagem = "Sem conexão com o servidor.") {
    super(mensagem);
    this.name = "ErroRede";
  }
}

export type Opcoes = {
  metodo?: "GET" | "POST" | "PUT" | "DELETE";
  corpo?: unknown;
  headers?: Record<string, string>;
  /** Web: "include" para o navegador mandar o cookie HttpOnly do refresh. */
  credentials?: RequestCredentials;
  timeoutMs?: number;
};

/** Faz a requisição e devolve o JSON (ou null sem corpo). Erro HTTP → ErroApi; sem resposta → ErroRede. */
export async function requisicao(
  fetchFn: typeof fetch,
  url: string,
  { metodo = "GET", corpo, headers = {}, credentials, timeoutMs = TEMPO_LIMITE_PADRAO_MS }: Opcoes = {},
): Promise<unknown> {
  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), timeoutMs);
  let resposta: Response;
  // FormData (upload de foto): o fetch escolhe o Content-Type com o boundary do multipart.
  const multipart = typeof FormData !== "undefined" && corpo instanceof FormData;
  const comJson = corpo !== undefined && !multipart;
  try {
    resposta = await fetchFn(url, {
      method: metodo,
      headers: { Accept: "application/json", ...(comJson ? { "Content-Type": "application/json" } : {}), ...headers },
      body: multipart ? (corpo as FormData) : comJson ? JSON.stringify(corpo) : undefined,
      credentials,
      signal: controle.signal,
    });
  } catch {
    throw new ErroRede(controle.signal.aborted ? "O servidor demorou para responder." : undefined);
  } finally {
    clearTimeout(limite);
  }
  const texto = await resposta.text();
  const json: unknown = texto ? safeJson(texto) : null;
  if (!resposta.ok) {
    const problema = problemSchema.safeParse(json);
    throw new ErroApi(
      resposta.status,
      problema.success ? (problema.data.codigo ?? null) : null,
      problema.success && problema.data.detail ? problema.data.detail : "Não foi possível concluir agora.",
    );
  }
  return json;
}

function safeJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}
