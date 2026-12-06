import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { FeedTab } from "@/domain/feed";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { carregarPaginaFeed, feedKeys, type MealView } from "./api/remoto";
import { contaQuery, useAcoesDoPost } from "./conta-queries";

export { feedKeys, type MealView } from "./api/remoto";
export type FeedItem = MealView;

/**
 * Feed da API por cursor. `data` já vem achatado (a lista que a tela mostra); `fetchNextPage` traz a próxima
 * página. O cliente repete enquanto o Render acorda, então aqui não há retry.
 */
export function useFeed(tab: FeedTab) {
  const cliente = useCliente();
  const client = useQueryClient();
  return useInfiniteQuery({
    queryKey: feedKeys.tab(tab),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const eu = await client.ensureQueryData(contaQuery(cliente));
      return carregarPaginaFeed(cliente, { apiUrl: apiUrl() }, eu.id, tab, pageParam);
    },
    getNextPageParam: (pagina) => pagina.proximoCursor,
    select: (dados) => dados.pages.flatMap((pagina) => pagina.itens),
    retry: false,
  });
}

export const useToggleLike = () => ({ mutate: useAcoesDoPost().post.curtir });
export const useToggleSave = () => ({ mutate: useAcoesDoPost().post.salvar });
/** Apaga o próprio post (só some depois que a API confirmar). */
export const useApagarPost = () => useAcoesDoPost().post.apagar;
