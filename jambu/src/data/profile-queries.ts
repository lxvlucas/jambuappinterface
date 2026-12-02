import { keepPreviousData, useInfiniteQuery, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { MealSort } from "@/domain/meals";
import { useCliente } from "./auth/auth-provider";
import type { ClienteApi } from "./api/cliente";
import { apiUrl } from "./api/config";
import {
  carregarPerfil,
  carregarPostsDoPerfil,
  carregarPostsDoRestaurante,
  carregarRestaurante,
  profileKeys,
  restaurantKeys,
  type PaginaMeals,
  type Profile,
  type RestaurantPage,
} from "./api/remoto";
import { contaQuery, useAcoesDoPost } from "./conta-queries";

export { profileKeys, restaurantKeys, type Profile, type RestaurantPage } from "./api/remoto";

const eu = (client: QueryClient, cliente: ClienteApi) => client.ensureQueryData(contaQuery(cliente));

/** O que as telas usam de uma consulta: os dados, os estados, recarregar e a próxima página. */
type Pagina<T> = {
  data: T | null | undefined;
  isPending: boolean;
  isError: boolean;
  refetch: () => Promise<unknown>;
  fetchNextPage: () => void;
};

/** Junta o cabeçalho (uma consulta) com os posts (por cursor) no formato que a tela já usa. */
function juntar<C, T>(
  cabecalho: { data: C | null | undefined; isPending: boolean; isError: boolean; refetch: () => Promise<unknown> },
  posts: {
    data: PaginaMeals[] | undefined;
    isPending: boolean;
    isError: boolean;
    refetch: () => Promise<unknown>;
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    fetchNextPage: () => Promise<unknown>;
  },
  montar: (c: C, meals: PaginaMeals["itens"]) => T,
): Pagina<T> {
  const existe = cabecalho.data !== null && cabecalho.data !== undefined;
  return {
    data: existe ? montar(cabecalho.data as C, (posts.data ?? []).flatMap((p) => p.itens)) : cabecalho.data === null ? null : undefined,
    isPending: cabecalho.isPending || (existe && posts.isPending),
    isError: cabecalho.isError || (existe && posts.isError),
    refetch: () => Promise.all([cabecalho.refetch(), posts.refetch()]),
    fetchNextPage: () => {
      if (posts.hasNextPage && !posts.isFetchingNextPage) void posts.fetchNextPage();
    },
  };
}

/** Perfil da pessoa (ou "me": o meu), com os posts por cursor. null em `data` = pessoa não encontrada. */
export function useProfile(userId: string | "me") {
  const cliente = useCliente();
  const client = useQueryClient();
  const cabecalho = useQuery({
    queryKey: profileKeys.user(userId),
    queryFn: async () => carregarPerfil(cliente, { apiUrl: apiUrl() }, await eu(client, cliente), userId),
    retry: false,
  });
  const alvo = cabecalho.data?.person.id;
  const posts = useInfiniteQuery({
    queryKey: profileKeys.meals(userId),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => carregarPostsDoPerfil(cliente, { apiUrl: apiUrl() }, alvo!, pageParam),
    getNextPageParam: (pagina) => pagina.proximoCursor,
    select: (dados) => dados.pages,
    enabled: alvo !== undefined,
    retry: false,
  });
  return juntar<NonNullable<typeof cabecalho.data>, Profile>(cabecalho, posts, (c, meals) => ({ ...c, meals }));
}

/** Página do restaurante: dados, resumo da API e os posts já na ordem do filtro (a API ordena). */
export function useRestaurantPage(id: string, sort: MealSort) {
  const cliente = useCliente();
  const cabecalho = useQuery({
    queryKey: restaurantKeys.detail(id),
    queryFn: () => carregarRestaurante(cliente, id),
    retry: false,
  });
  const posts = useInfiniteQuery({
    queryKey: restaurantKeys.meals(id, sort),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => carregarPostsDoRestaurante(cliente, { apiUrl: apiUrl() }, id, sort, pageParam),
    getNextPageParam: (pagina) => pagina.proximoCursor,
    select: (dados) => dados.pages,
    // Trocar o filtro mantém a grade anterior até a nova ordem chegar (o cabeçalho não volta ao "carregando").
    placeholderData: keepPreviousData,
    enabled: cabecalho.data !== null && cabecalho.data !== undefined,
    retry: false,
  });
  return juntar<NonNullable<typeof cabecalho.data>, RestaurantPage>(cabecalho, posts, (c, meals) => ({ ...c, meals }));
}

/** Salvar/remover o restaurante na Eatlist (muda na hora; volta se a API recusar). */
export const useToggleRestaurantSave = () => ({ mutate: useAcoesDoPost().post.salvarRestaurante });
