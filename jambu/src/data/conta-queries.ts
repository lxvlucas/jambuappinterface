import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useCliente } from "./auth/auth-provider";
import type { ClienteApi } from "./api/cliente";
import { apiUrl } from "./api/config";
import { carregarEu, contaKeys } from "./api/remoto";
import { criarAcoesDoPost, criarComentador } from "./acoes-do-post";

/** Quem está usando o app: muda pouco, então fica 5 min sem recarregar. */
export const contaQuery = (cliente: ClienteApi) =>
  queryOptions({
    queryKey: contaKeys.eu,
    queryFn: () => carregarEu(cliente, apiUrl()),
    staleTime: 5 * 60_000,
    retry: false,
  });

export function useConta() {
  return useQuery(contaQuery(useCliente()));
}

/** Ações do post (curtir, salvar, seguir) e o comentador: um de cada por montagem do app. */
export function useAcoesDoPost() {
  const client = useQueryClient();
  const cliente = useCliente();
  const [acoes] = useState(() => ({
    post: criarAcoesDoPost(client, cliente),
    comentar: criarComentador(cliente, randomUUID),
  }));
  return acoes;
}
