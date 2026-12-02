import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import type { NewCollection } from "@/domain/jambu";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { adicionarALista, carregarEatlist, carregarLista, carregarPicker, criarCriadorDeListas } from "./api/eatlist";
import { contaQuery } from "./conta-queries";

export type { Eatlist, ListDetail, ListRow, PickerData, RestaurantRow } from "./api/eatlist";

export const eatlistKeys = {
  all: ["eatlist"] as const,
  list: (id: string) => ["eatlist", "list", id] as const,
  picker: ["eatlist", "picker"] as const,
};

/** Aba Eatlist: listas (minhas e salvas), posts salvos e restaurantes salvos. */
export function useEatlist() {
  const cliente = useCliente();
  return useQuery({ queryKey: eatlistKeys.all, queryFn: () => carregarEatlist(cliente, { apiUrl: apiUrl() }), retry: false });
}

/** Tela da lista. null em `data` = lista não encontrada. */
export function useList(id: string) {
  const cliente = useCliente();
  const client = useQueryClient();
  return useQuery({
    queryKey: eatlistKeys.list(id),
    queryFn: async () => carregarLista(cliente, { apiUrl: apiUrl() }, await client.ensureQueryData(contaQuery(cliente)), id),
    retry: false,
  });
}

/** Dados do "Escolher posts" (criar lista e adicionar à lista). */
export function usePickerData() {
  const cliente = useCliente();
  const client = useQueryClient();
  return useQuery({
    queryKey: eatlistKeys.picker,
    queryFn: async () => carregarPicker(cliente, { apiUrl: apiUrl() }, await client.ensureQueryData(contaQuery(cliente))),
    retry: false,
  });
}

/** Cria uma lista minha já com os itens escolhidos (e a capa, se escolhida). Devolve o id para abrir a lista nova. */
export function useCreateList() {
  const client = useQueryClient();
  const cliente = useCliente();
  const [criar] = useState(() => criarCriadorDeListas(cliente, randomUUID));
  return useMutation({
    mutationFn: (input: NewCollection) => criar(input),
    onSuccess: () => client.invalidateQueries({ queryKey: eatlistKeys.all }),
  });
}

/** Adiciona itens no fim de uma lista minha. */
export function useAddToList(id: string) {
  const client = useQueryClient();
  const cliente = useCliente();
  return useMutation({
    mutationFn: (items: { mealIds: string[]; restaurantIds: string[] }) => adicionarALista(cliente, id, items),
    onSuccess: () => client.invalidateQueries({ queryKey: eatlistKeys.all }),
  });
}
