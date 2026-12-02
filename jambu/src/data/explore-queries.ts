import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { buscarNoExplorar, carregarExplorar } from "./api/explorar";
import { termoBuscavel } from "./api/publicar";
import { obterLocalizacaoAproximada } from "./localizacao";
import { useDebounced } from "./use-debounced";

export type { ExploreHome, ExploreSearch } from "./api/explorar";
export const exploreKeys = {
  all: ["explore"] as const,
  home: ["explore", "home"] as const,
  search: (termo: string) => ["explore", "search", termo] as const,
};

/** Início do Explorar: em alta, restaurantes e pessoas da região (pede a localização "durante o uso" uma vez). */
export function useExplore() {
  const cliente = useCliente();
  return useQuery({
    queryKey: exploreKeys.home,
    queryFn: async () => carregarExplorar(cliente, { apiUrl: apiUrl() }, await obterLocalizacaoAproximada()),
    retry: false,
  });
}

/**
 * Busca do Explorar no servidor, 300 ms depois da última tecla. `searching`: o termo já dá para buscar (2 letras
 * ou números); antes disso a tela mostra o início. Enquanto a busca nova não chega, os resultados anteriores ficam.
 */
export function useExploreSearch(query: string) {
  const cliente = useCliente();
  const termo = useDebounced(query.trim(), 300);
  const busca = useQuery({
    queryKey: exploreKeys.search(termo),
    queryFn: () => buscarNoExplorar(cliente, { apiUrl: apiUrl() }, termo),
    enabled: termoBuscavel(termo),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const searching = termoBuscavel(query);
  return {
    searching,
    data: searching ? busca.data : undefined,
    settled: searching && termo === query.trim() && busca.isSuccess && !busca.isPlaceholderData,
    isError: searching && busca.isError,
  };
}
