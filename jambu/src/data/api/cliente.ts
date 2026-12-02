// O único cliente autenticado do app (fase 5). As telas não chamam fetch: os hooks em src/data/*-queries.ts usam
// `ler` (GET) e `escrever` (POST/PUT/DELETE). Regras:
// - só caminho relativo /api/...: o Bearer nunca sai para outro endereço;
// - o token vem da Sessao a cada chamada; 401 descarta o access, renova uma vez e repete uma vez;
// - leitura repete enquanto o Render acorda (rede caída, 5xx), com espera crescente até ~2 min;
// - escrita não repete sozinha (quem chama repete as idempotentes, com a mesma Idempotency-Key);
// - a resposta é validada com Zod; nada de corpo, token ou cabeçalho no console.
import type { z } from "zod";
import type { Sessao } from "@/data/auth/session";
import { ErroApi, ErroRede, requisicao, type Opcoes } from "./http";

/** Esperas entre tentativas de leitura: somam 2 min, o tempo de o Render (plano gratuito) acordar. */
export const ESPERAS_LEITURA_MS = [2_000, 4_000, 8_000, 16_000, 30_000, 30_000, 30_000] as const;

export type Escrita = Pick<Opcoes, "corpo" | "headers"> & { metodo: "POST" | "PUT" | "DELETE" };
/** Arquivo local do aparelho (ex.: a foto recortada em file:///…). */
export type ArquivoLocal = { uri: string; nome: string; tipo: string };

type Config = {
  apiUrl: string;
  fetch: typeof fetch;
  sessao: Pick<Sessao, "tokenDeAcesso" | "descartarAcesso">;
  esperar?: (ms: number) => Promise<void>;
};

export type ClienteApi = ReturnType<typeof criarCliente>;

const CAMINHO_DA_API = /^\/api\/[A-Za-z0-9\-._~/?&=%:,]*$/;

function validarCaminho(caminho: string) {
  if (!CAMINHO_DA_API.test(caminho) || caminho.includes("..") || caminho.includes("//")) {
    throw new Error("O cliente só aceita caminho relativo /api/... da API do Jambu.");
  }
}

/** Falha passageira (servidor acordando): rede ou 5xx. Resposta fora do contrato não melhora repetindo. */
const repetivel = (erro: unknown) =>
  erro instanceof ErroRede || (erro instanceof ErroApi && erro.status >= 500 && erro.codigo !== "resposta_invalida");

export function criarCliente({ apiUrl, fetch, sessao, esperar = (ms) => new Promise((r) => setTimeout(r, ms)) }: Config) {
  /** Uma chamada autenticada; 401 → descarta o access, renova e repete uma vez. */
  async function autenticada(caminho: string, opcoes: Opcoes): Promise<unknown> {
    validarCaminho(caminho);
    const enviar = async () => {
      const token = await sessao.tokenDeAcesso();
      try {
        return { ok: true as const, json: await requisicao(fetch, `${apiUrl}${caminho}`, { ...opcoes, headers: { ...opcoes.headers, Authorization: `Bearer ${token}` } }) };
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 401) {
          sessao.descartarAcesso(token);
          return { ok: false as const, erro };
        }
        throw erro;
      }
    };
    const primeira = await enviar();
    if (primeira.ok) return primeira.json;
    const segunda = await enviar();
    if (segunda.ok) return segunda.json;
    throw segunda.erro;
  }

  function validar<T>(json: unknown, schema: z.ZodType<T>): T {
    const resultado = schema.safeParse(json);
    if (!resultado.success) throw new ErroApi(502, "resposta_invalida", "O servidor respondeu algo inesperado. Tente de novo.");
    return resultado.data;
  }

  return {
    /** GET validado; repete enquanto o servidor acorda. */
    async ler<T>(caminho: string, schema: z.ZodType<T>): Promise<T> {
      for (let tentativa = 0; ; tentativa++) {
        try {
          return validar(await autenticada(caminho, { metodo: "GET" }), schema);
        } catch (erro) {
          const espera = ESPERAS_LEITURA_MS[tentativa];
          if (!repetivel(erro) || espera === undefined) throw erro;
          await esperar(espera);
        }
      }
    },
    /** Upload multipart (campo `arquivo`), uma tentativa. No React Native o FormData aceita { uri, name, type }. */
    async enviarArquivo<T>(caminho: string, arquivo: ArquivoLocal, schema: z.ZodType<T>): Promise<T> {
      const form = new FormData();
      form.append("arquivo", { uri: arquivo.uri, name: arquivo.nome, type: arquivo.tipo } as unknown as Blob);
      return validar(await autenticada(caminho, { metodo: "POST", corpo: form }), schema);
    },
    /** POST/PUT/DELETE, uma tentativa. Com schema, valida o corpo; sem schema, resolve sem valor (ex.: 204). */
    async escrever<T = undefined>(caminho: string, opcoes: Escrita, schema?: z.ZodType<T>): Promise<T> {
      const json = await autenticada(caminho, opcoes);
      return (schema ? validar(json, schema) : undefined) as T;
    },
  };
}
