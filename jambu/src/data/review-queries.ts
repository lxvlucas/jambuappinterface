import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useEffect, useState } from "react";
import type { ReviewDraft } from "@/domain/jambu";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { buscarRestaurantes, carregarRecentes, termoBuscavel } from "./api/publicar";
import { carregarRestaurante, feedKeys, mealKeys, restaurantKeys } from "./api/remoto";
import { contaQuery } from "./conta-queries";
import { usePublicador } from "./publicador-provider";

// Região do catálogo de restaurantes (Grande São Luís). Sem GPS no MVP: é um rótulo fixo.
const catalogArea = "São Luís, MA";
/** Espera depois da última tecla antes de buscar (não chama a API a cada letra). */
const ESPERA_BUSCA_MS = 300;

/** Passo "Onde foi essa experiência?": a região e os restaurantes dos meus últimos posts. */
export function useRestaurantPicker() {
  const cliente = useCliente();
  const client = useQueryClient();
  return useQuery({
    queryKey: ["review", "restaurant-picker"],
    queryFn: async () => ({
      area: catalogArea,
      recent: await carregarRecentes(cliente, { apiUrl: apiUrl() }, await client.ensureQueryData(contaQuery(cliente))),
    }),
    retry: false,
  });
}

/** O valor depois de `ms` sem mudar. */
function useDebounced<T>(valor: T, ms: number): T {
  const [atual, setAtual] = useState(valor);
  useEffect(() => {
    const espera = setTimeout(() => setAtual(valor), ms);
    return () => clearTimeout(espera);
  }, [valor, ms]);
  return atual;
}

/**
 * Busca de restaurante no servidor. `searching`: o termo já dá para buscar (2 letras ou números); antes disso a
 * tela mostra os recentes. Enquanto a busca nova não chega, os resultados anteriores ficam na tela.
 */
export function useRestaurantSearch(query: string) {
  const cliente = useCliente();
  const [tokenSessao] = useState(randomUUID);
  const termo = useDebounced(query.trim(), ESPERA_BUSCA_MS);
  const busca = useQuery({
    queryKey: ["review", "search", termo],
    queryFn: () => buscarRestaurantes(cliente, termo, tokenSessao),
    enabled: termoBuscavel(termo),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const searching = termoBuscavel(query);
  return {
    searching,
    results: searching ? (busca.data ?? []) : [],
    /** Já há resposta para o termo atual (para dizer "nenhum encontrado" só depois de buscar). */
    settled: searching && termo === query.trim() && busca.isSuccess && !busca.isPlaceholderData,
    isError: searching && busca.isError,
  };
}

/** O restaurante escolhido no rascunho (cabeçalho e resumo da avaliação). */
export function useDraftRestaurant(id: string) {
  const cliente = useCliente();
  const query = useQuery({
    queryKey: restaurantKeys.detail(id),
    queryFn: () => carregarRestaurante(cliente, id),
    enabled: id !== "",
    retry: false,
  });
  return query.data?.restaurant;
}

/**
 * Publica a avaliação: as fotos sobem (uma vez cada) e depois o post, com Idempotency-Key (tentar de novo não
 * duplica). O post entra no feed na hora (a moderação acontece depois, sem a pessoa ver). O botão usa isPending
 * para bloquear o envio duplo.
 */
export function usePublishMeal() {
  const client = useQueryClient();
  const publicador = usePublicador();
  return useMutation({
    mutationFn: (draft: ReviewDraft) => publicador.publicar(draft),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: feedKeys.all }),
        client.invalidateQueries({ queryKey: mealKeys.all }),
        // O post novo entra no meu perfil, na página do restaurante e nos recentes do seletor.
        client.invalidateQueries({ queryKey: ["profile"] }),
        client.invalidateQueries({ queryKey: ["restaurant"] }),
        client.invalidateQueries({ queryKey: ["review"] }),
        client.invalidateQueries({ queryKey: ["eatlist"] }),
        client.invalidateQueries({ queryKey: ["explore"] }),
      ]),
  });
}
