// Liga a Sessao ao React: um contexto com a sessão do app e o hook useSessao() (estado + ações), e o cliente da API
// (useCliente) que os hooks de dados usam. O canal depende da plataforma (sessao-do-app.ts no Android/iOS,
// sessao-do-app.web.ts na web).
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { criarCliente, type ClienteApi } from "@/data/api/cliente";
import { apiUrl } from "@/data/api/config";
import { acordarApi } from "@/data/api/http";
import { criarSessaoDoApp } from "./sessao-do-app";
import type { Sessao } from "./session";

type ValorSessao = { sessao: Sessao; cliente: ClienteApi };
const Contexto = createContext<ValorSessao | null>(null);

function criar(): ValorSessao {
  const sessao = criarSessaoDoApp();
  return { sessao, cliente: criarCliente({ apiUrl: apiUrl(), fetch: globalThis.fetch.bind(globalThis), sessao }) };
}

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [valor] = useState(criar);
  const queryClient = useQueryClient();
  const { sessao } = valor;
  useEffect(() => {
    acordarApi(globalThis.fetch.bind(globalThis), apiUrl());
    void sessao.restaurar();
  }, [sessao]);
  // Saiu (ou a sessão expirou): nada do que a conta anterior via fica no cache para a próxima.
  useEffect(
    () =>
      sessao.assinar(() => {
        if (sessao.estado() === "saiu") queryClient.clear();
      }),
    [sessao, queryClient],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

function useContexto() {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useSessao/useCliente fora do SessaoProvider.");
  return valor;
}

/** Sessão do app: `sessao` para chamar (entrar, sair, tokenDeAcesso…) e o estado atual, que re-renderiza. */
export function useSessao() {
  const { sessao } = useContexto();
  const estado = useSyncExternalStore(sessao.assinar, sessao.estado, sessao.estado);
  const motivo = useSyncExternalStore(sessao.assinar, sessao.motivo, sessao.motivo);
  return { sessao, estado, motivo };
}

/** Cliente autenticado da API, só para os hooks em src/data/*-queries.ts (as telas não o usam). */
export function useCliente(): ClienteApi {
  return useContexto().cliente;
}
