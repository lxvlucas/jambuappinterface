// Curtir, salvar, seguir e comentar com a API (fase 5a). Sem React: recebe o QueryClient e o cliente, para os testes
// rodarem sem tela.
// - Otimista: muda na hora em todo lugar onde o post aparece (feed e post) e volta ao estado anterior se der erro.
// - Em fila por alvo: tocar duas vezes rápido manda PUT e depois DELETE, nessa ordem; o estado final é o último toque.
// - Ao terminar, recarrega o que mostra contagens (feed, post, perfil, restaurante, Eatlist, Explorar).
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { ClienteApi } from "./api/cliente";
import { comentarioSchema } from "./api/schemas";
import {
  feedKeys,
  mealKeys,
  profileKeys,
  restaurantKeys,
  type MealDetail,
  type MealView,
  type PaginaFeed,
  type ProfileHeader,
  type RestaurantHeader,
} from "./api/remoto";

type Mudanca = (view: MealView) => MealView;

/** Aplica a mudança em todo post em cache (todas as abas do feed e as telas de post). */
function mudarPosts(client: QueryClient, mudanca: Mudanca) {
  client.setQueriesData<InfiniteData<PaginaFeed>>({ queryKey: feedKeys.all }, (dados) =>
    dados ? { ...dados, pages: dados.pages.map((p) => ({ ...p, itens: p.itens.map(mudanca) })) } : dados,
  );
  client.setQueriesData<MealDetail | null>({ queryKey: mealKeys.all }, (dados) => (dados ? { ...dados, ...mudanca(dados) } : dados));
}

/** Estado atual de um post no cache (o mais recente que aparecer). */
function acharPost(client: QueryClient, mealId: string): MealView | undefined {
  const detalhe = client.getQueryData<MealDetail | null>(mealKeys.detail(mealId));
  if (detalhe) return detalhe;
  for (const [, dados] of client.getQueriesData<InfiniteData<PaginaFeed>>({ queryKey: feedKeys.all })) {
    const achado = dados?.pages.flatMap((p) => p.itens).find((v) => v.meal.id === mealId);
    if (achado) return achado;
  }
  return undefined;
}

/** Cabeçalho do perfil em cache (só a chave ["profile", id]; os posts ficam em ["profile", id, "meals"]). */
const perfilEmCache = (client: QueryClient, userId: string) => client.getQueryData<ProfileHeader | null>(profileKeys.user(userId));

/** Muda o botão e os seguidores no perfil em cache; os seguidores só mudam se o estado mudou. */
function mudarPerfil(client: QueryClient, userId: string, following: boolean) {
  client.setQueryData<ProfileHeader | null>(profileKeys.user(userId), (dados) =>
    !dados || dados.following === following
      ? dados
      : { ...dados, following, followers: Math.max(0, dados.followers + (following ? 1 : -1)) },
  );
}

function seguindoNoCache(client: QueryClient, userId: string): boolean {
  const perfil = perfilEmCache(client, userId);
  if (perfil) return perfil.following;
  for (const [, dados] of client.getQueriesData<InfiniteData<PaginaFeed>>({ queryKey: feedKeys.all })) {
    const achado = dados?.pages.flatMap((p) => p.itens).find((v) => v.meal.user.id === userId);
    if (achado) return achado.following;
  }
  for (const [, dados] of client.getQueriesData<MealDetail | null>({ queryKey: mealKeys.all })) {
    if (dados?.meal.user.id === userId) return dados.following;
  }
  return false;
}

const curtida = (mealId: string, liked: boolean): Mudanca => (v) =>
  v.meal.id !== mealId || v.liked === liked
    ? v
    : { ...v, liked, meal: { ...v.meal, stats: { ...v.meal.stats, likesCount: Math.max(0, v.meal.stats.likesCount + (liked ? 1 : -1)) } } };
const salvo = (mealId: string, saved: boolean): Mudanca => (v) => (v.meal.id !== mealId ? v : { ...v, saved });
const seguindo = (userId: string, following: boolean): Mudanca => (v) => (v.meal.user.id !== userId ? v : { ...v, following });

export function criarAcoesDoPost(client: QueryClient, cliente: ClienteApi) {
  // Uma fila por alvo (curtida de um post, seguimento de uma pessoa) e quantas ações ainda faltam nela.
  const filas = new Map<string, Promise<void>>();
  const faltam = new Map<string, number>();
  const recarregar = () =>
    Promise.all(
      [feedKeys.all, mealKeys.all, ["profile"], ["restaurant"], ["eatlist"], ["explore"]].map((queryKey) =>
        client.invalidateQueries({ queryKey }),
      ),
    );

  /** Liga/desliga com PUT/DELETE; muda na hora e volta se a API recusar. Recarrega quando a fila do alvo esvazia. */
  function alternar(chave: string, rota: string, ligar: boolean, aplicar: (valor: boolean) => void) {
    aplicar(ligar);
    faltam.set(chave, (faltam.get(chave) ?? 0) + 1);
    const tarefa = async () => {
      try {
        await cliente.escrever(rota, { metodo: ligar ? "PUT" : "DELETE" });
      } catch {
        aplicar(!ligar);
      }
      const restantes = (faltam.get(chave) ?? 1) - 1;
      if (restantes > 0) {
        faltam.set(chave, restantes);
        return;
      }
      faltam.delete(chave);
      filas.delete(chave);
      await recarregar();
    };
    const atual = (filas.get(chave) ?? Promise.resolve()).then(tarefa);
    filas.set(chave, atual);
  }

  return {
    curtir(mealId: string) {
      const ligar = !(acharPost(client, mealId)?.liked ?? false);
      alternar(`curtida:${mealId}`, `/api/meals/${encodeURIComponent(mealId)}/curtida`, ligar, (v) => mudarPosts(client, curtida(mealId, v)));
    },
    salvar(mealId: string) {
      const ligar = !(acharPost(client, mealId)?.saved ?? false);
      alternar(`salvo:${mealId}`, `/api/meals/${encodeURIComponent(mealId)}/salvo`, ligar, (v) => mudarPosts(client, salvo(mealId, v)));
    },
    seguir(userId: string) {
      const ligar = !seguindoNoCache(client, userId);
      alternar(`seguimento:${userId}`, `/api/usuarios/${encodeURIComponent(userId)}/seguimento`, ligar, (v) => {
        mudarPosts(client, seguindo(userId, v));
        mudarPerfil(client, userId, v);
      });
    },
    /**
     * Apaga o próprio post (a API confere que é de quem pede). Não é otimista: só some depois do 204; se a API
     * recusar, o erro volta para a tela. Recarrega perfil, restaurante, Eatlist e Explorar, mas não a tela do post.
     */
    async apagar(mealId: string) {
      await cliente.escrever(`/api/meals/${encodeURIComponent(mealId)}`, { metodo: "DELETE" });
      client.setQueriesData<InfiniteData<PaginaFeed>>({ queryKey: feedKeys.all }, (dados) =>
        dados ? { ...dados, pages: dados.pages.map((p) => ({ ...p, itens: p.itens.filter((v) => v.meal.id !== mealId) })) } : dados,
      );
      client.removeQueries({ queryKey: mealKeys.detail(mealId), exact: true });
      await Promise.all(
        [feedKeys.all, ["profile"], ["restaurant"], ["eatlist"], ["explore"]].map((queryKey) => client.invalidateQueries({ queryKey })),
      );
    },
    /** Salvar/tirar o restaurante dos salvos (Eatlist). */
    salvarRestaurante(restauranteId: string) {
      const ligar = !(client.getQueryData<RestaurantHeader | null>(restaurantKeys.detail(restauranteId))?.saved ?? false);
      alternar(`restaurante:${restauranteId}`, `/api/restaurantes/${encodeURIComponent(restauranteId)}/salvo`, ligar, (v) =>
        client.setQueryData<RestaurantHeader | null>(restaurantKeys.detail(restauranteId), (dados) => (dados ? { ...dados, saved: v } : dados)),
      );
    },
  };
}

export type AcoesDoPost = ReturnType<typeof criarAcoesDoPost>;

/**
 * Publica comentário com Idempotency-Key: a mesma (post + texto) é reaproveitada até dar certo, então tocar em
 * enviar de novo depois de uma falha não duplica. Respostas a comentário ainda não existem na API.
 */
export function criarComentador(cliente: ClienteApi, novaChave: () => string) {
  const pendentes = new Map<string, string>();
  return async function comentar(mealId: string, texto: string, parentId?: string) {
    if (parentId) throw new Error("Respostas a comentários chegam em breve.");
    const alvo = `${mealId}\n${texto}`;
    const chave = pendentes.get(alvo) ?? novaChave();
    pendentes.set(alvo, chave);
    const comentario = await cliente.escrever(
      `/api/meals/${encodeURIComponent(mealId)}/comentarios`,
      { metodo: "POST", corpo: { texto }, headers: { "Idempotency-Key": chave } },
      comentarioSchema,
    );
    pendentes.delete(alvo);
    return comentario;
  };
}
