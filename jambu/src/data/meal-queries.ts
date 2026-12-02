import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCliente } from "./auth/auth-provider";
import { apiUrl } from "./api/config";
import { ErroRede } from "./api/http";
import { carregarMeal, feedKeys, mealKeys } from "./api/remoto";
import { contaQuery, useAcoesDoPost } from "./conta-queries";

export { mealKeys, type MealDetail } from "./api/remoto";

/** null em `data` = a meal não existe (ou foi removida pela moderação). */
export function useMeal(id: string) {
  const cliente = useCliente();
  const client = useQueryClient();
  return useQuery({
    queryKey: mealKeys.detail(id),
    queryFn: async () => carregarMeal(cliente, { apiUrl: apiUrl() }, await client.ensureQueryData(contaQuery(cliente)), id),
    retry: false,
  });
}

/** A API ainda não tem respostas a comentários (decisão A de 02/12): "Responder" fica visível e desabilitado. */
export const respostasDisponiveis = false;

type NewComment = { mealId: string; text: string; parentId?: string };

/**
 * Publica um comentário. Sem rede, tenta de novo com a mesma Idempotency-Key (não duplica). Depois atualiza o
 * post (lista e contagem) e o feed.
 */
export function useAddComment() {
  const client = useQueryClient();
  const { comentar } = useAcoesDoPost();
  return useMutation({
    mutationFn: ({ mealId, text, parentId }: NewComment) => comentar(mealId, text, parentId),
    retry: (tentativas, erro) => erro instanceof ErroRede && tentativas < 2,
    onSettled: (_dados, _erro, { mealId }) =>
      Promise.all([
        client.invalidateQueries({ queryKey: mealKeys.detail(mealId) }),
        client.invalidateQueries({ queryKey: feedKeys.all }),
      ]),
  });
}

export const useToggleFollow = () => ({ mutate: useAcoesDoPost().post.seguir });
