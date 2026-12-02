import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import type { Meal, NewCollection, Person, Restaurant } from "@/domain/jambu";
import { mealCover, restaurantSummary } from "@/domain/meals";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { adicionarALista, carregarEatlist, carregarLista, carregarPicker, criarCriadorDeListas, type RestaurantRow } from "./api/eatlist";
import { contaQuery } from "./conta-queries";
import { repository } from "./repository";

export type { Eatlist, ListDetail, ListRow, PickerData, RestaurantRow } from "./api/eatlist";

export const eatlistKeys = {
  all: ["eatlist"] as const,
  list: (id: string) => ["eatlist", "list", id] as const,
  picker: ["eatlist", "picker"] as const,
};
export const exploreKeys = { all: ["explore"] as const };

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

// ---- Explorar: ainda com os dados de exemplo; vai para a API na 5d-2. ----
const recentFirst = (a: Meal, b: Meal) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

function exampleRestaurantRow(meals: readonly Meal[], restaurant: Restaurant): RestaurantRow {
  const here = meals.filter((meal) => meal.restaurant.id === restaurant.id).sort(recentFirst);
  const summary = restaurantSummary(here);
  const cover = here.map(mealCover).find(Boolean) ?? null;
  return { restaurant, coverUrl: cover?.imageUrl ?? null, reviews: summary.reviews, average: summary.average };
}

export type ExploreData = { meals: Meal[]; restaurants: RestaurantRow[]; people: Person[] };

async function loadExplore(): Promise<ExploreData> {
  const state = repository.getSnapshot();
  return {
    meals: state.meals,
    restaurants: state.restaurants.map((place) => exampleRestaurantRow(state.meals, place)),
    // Quem está usando o app não aparece em "Pessoas para seguir" nem na busca de pessoas.
    people: state.people.filter((person) => person.id !== state.currentUser.id),
  };
}

/** Dados do Explorar (a tela calcula "em alta" e a busca, que são regras puras). */
export function useExploreData() {
  return useQuery({ queryKey: exploreKeys.all, queryFn: loadExplore });
}
