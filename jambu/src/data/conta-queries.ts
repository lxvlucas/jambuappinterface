import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { useCliente } from "./auth/auth-provider";
import type { ClienteApi } from "./api/cliente";
import { apiUrl } from "./api/config";
import { carregarConta, enviarFotoPerfil, salvarPerfil, type FormPerfil } from "./api/editar-perfil";
import { carregarEu, contaKeys, feedKeys, profileKeys } from "./api/remoto";
import type { ContaDto } from "./api/schemas";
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

const dadosDaContaKey = ["conta", "dados"] as const;

/** Nome, bio, username e e-mail da conta (tela Editar perfil). Sempre do servidor ao abrir a tela. */
export function useDadosDaConta() {
  const cliente = useCliente();
  return useQuery({ queryKey: dadosDaContaKey, queryFn: () => carregarConta(cliente), staleTime: 0, retry: false });
}

/** Nome, foto e bio aparecem no perfil, no feed e em quem sou eu: recarrega os três. */
const recarregarPerfil = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: contaKeys.eu }),
    client.invalidateQueries({ queryKey: profileKeys.all }),
    client.invalidateQueries({ queryKey: feedKeys.all }),
  ]);

export function useSalvarPerfil() {
  const cliente = useCliente();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ conta, form }: { conta: ContaDto; form: FormPerfil }) => salvarPerfil(cliente, conta, form),
    onSuccess: (conta) => {
      client.setQueryData(dadosDaContaKey, conta);
      return recarregarPerfil(client);
    },
  });
}

/** Envia a foto já recortada em 1:1 e no tamanho exato. */
export function useEnviarFotoPerfil() {
  const cliente = useCliente();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (uri: string) => enviarFotoPerfil(cliente, uri),
    onSuccess: () => recarregarPerfil(client),
  });
}
