// Liga a Sessao ao React: um contexto com a sessão do app e o hook useSessao() (estado + ações).
// O canal depende da plataforma (sessao-do-app.ts no Android/iOS, sessao-do-app.web.ts na web).
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { apiUrl } from "@/data/api/config";
import { acordarApi } from "@/data/api/http";
import { criarSessaoDoApp } from "./sessao-do-app";
import type { Sessao } from "./session";

const Contexto = createContext<Sessao | null>(null);

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao] = useState(criarSessaoDoApp);
  useEffect(() => {
    acordarApi(globalThis.fetch.bind(globalThis), apiUrl());
    void sessao.restaurar();
  }, [sessao]);
  return <Contexto.Provider value={sessao}>{children}</Contexto.Provider>;
}

/** Sessão do app: `sessao` para chamar (entrar, sair, tokenDeAcesso…) e o estado atual, que re-renderiza. */
export function useSessao() {
  const sessao = useContext(Contexto);
  if (!sessao) throw new Error("useSessao fora do SessaoProvider.");
  const estado = useSyncExternalStore(sessao.assinar, sessao.estado, sessao.estado);
  const motivo = useSyncExternalStore(sessao.assinar, sessao.motivo, sessao.motivo);
  return { sessao, estado, motivo };
}
