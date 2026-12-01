// Sessão do app na web: refresh em cookie HttpOnly (o JS não lê); no navegador só fica a marca "há sessão",
// sem segredo. O operacaoId pendente fica em memória (não precisa sobreviver a recarregar a página).
import * as Crypto from "expo-crypto";
import { apiUrl } from "@/data/api/config";
import type { Armazem } from "./armazem";
import { criarCanalWeb } from "./canal-web";
import { criarSessao, type Sessao } from "./session";

function armazemEmMemoria(): Armazem {
  const dados = new Map<string, string>();
  return {
    ler: async (chave) => dados.get(chave) ?? null,
    gravar: async (chave, valor) => {
      dados.set(chave, valor);
    },
    apagar: async (chave) => {
      dados.delete(chave);
    },
  };
}

const marcador: Armazem = {
  ler: async (chave) => globalThis.localStorage?.getItem(chave) ?? null,
  gravar: async (chave, valor) => globalThis.localStorage?.setItem(chave, valor),
  apagar: async (chave) => globalThis.localStorage?.removeItem(chave),
};

export function criarSessaoDoApp(): Sessao {
  return criarSessao({
    canal: criarCanalWeb({ apiUrl: apiUrl(), fetch: globalThis.fetch.bind(globalThis), marcador }),
    armazem: armazemEmMemoria(),
    novoId: Crypto.randomUUID,
  });
}
