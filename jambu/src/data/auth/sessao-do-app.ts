// Sessão do app no Android/iOS: refresh e operacaoId pendente no SecureStore.
// (A web usa sessao-do-app.web.ts: o Metro escolhe o arquivo pela plataforma.)
import * as Crypto from "expo-crypto";
import { apiUrl } from "@/data/api/config";
import { armazemSeguro } from "./armazem-seguro";
import { criarCanalNativo } from "./canal-nativo";
import { criarSessao, type Sessao } from "./session";

export function criarSessaoDoApp(): Sessao {
  return criarSessao({
    canal: criarCanalNativo({ apiUrl: apiUrl(), fetch: globalThis.fetch.bind(globalThis), armazem: armazemSeguro }),
    armazem: armazemSeguro,
    novoId: Crypto.randomUUID,
  });
}
