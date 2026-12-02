// Um publicador por fluxo de avaliação: guarda as fotos já enviadas e a Idempotency-Key do post enquanto o
// fluxo (modal review/) está aberto. Fechar o fluxo desmonta o provider e descarta tudo, como o rascunho.
import { randomUUID } from "expo-crypto";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useCliente } from "./auth/auth-provider";
import { criarPublicador, type Publicador } from "./api/publicar";

const Contexto = createContext<Publicador | null>(null);

export function PublicadorProvider({ children }: { children: ReactNode }) {
  const cliente = useCliente();
  const [publicador] = useState(() => criarPublicador(cliente, randomUUID));
  return <Contexto.Provider value={publicador}>{children}</Contexto.Provider>;
}

export function usePublicador(): Publicador {
  const publicador = useContext(Contexto);
  if (!publicador) throw new Error("usePublicador precisa estar dentro do fluxo review/ (PublicadorProvider).");
  return publicador;
}
