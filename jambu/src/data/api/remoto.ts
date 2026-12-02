// Leituras da API para as telas (fase 5a): funções puras que recebem o cliente e devolvem o formato que as telas
// já usam (MealView, MealDetail). Os hooks em src/data/*-queries.ts só as embrulham no TanStack Query.
import type { FeedTab } from "@/domain/feed";
import type { Meal } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { ErroApi } from "./http";
import { absoluteUrl, commentFromApi, mealFromApi, type MapperContext } from "./mappers";
import { comentarioPageSchema, contaSchema, mealPageSchema, mealSchema, perfilSchema, type MealDto } from "./schemas";

/** Uma meal do ponto de vista de quem vê: curtiu, salvou, segue o autor, é sua. */
export type MealView = { meal: Meal; liked: boolean; saved: boolean; following: boolean; mine: boolean };
export type MealDetail = MealView & {
  /** Foto de quem está vendo, para a barra de comentário. */
  viewerAvatarUrl: string | null;
};
export type PaginaFeed = { itens: MealView[]; proximoCursor: string | null };
/** Quem está usando o app. */
export type Eu = { id: string; username: string; nome: string; avatarUrl: string | null };

export const contaKeys = { eu: ["conta", "eu"] as const };
export const feedKeys = {
  all: ["feed"] as const,
  tab: (tab: FeedTab) => ["feed", tab] as const,
};
export const mealKeys = {
  all: ["meal"] as const,
  detail: (id: string) => ["meal", id] as const,
};

const FEED_POR_PAGINA = 20;
const COMENTARIOS_NO_POST = 50;
const abas: Record<FeedTab, "PARA_VOCE" | "SEGUINDO"> = { forYou: "PARA_VOCE", following: "SEGUINDO" };
const id = (valor: string) => encodeURIComponent(valor);

export function viewFromApi(dto: MealDto, ctx: MapperContext, euId: string): MealView {
  const { meal, likedByMe, savedByMe, followingAuthor } = mealFromApi(dto, ctx);
  return { meal, liked: likedByMe, saved: savedByMe, following: followingAuthor, mine: dto.autor.id === euId };
}

/** Conta (GET /api/usuarios/me) e a foto aprovada do perfil público. */
export async function carregarEu(cliente: ClienteApi, apiUrl: string): Promise<Eu> {
  const conta = await cliente.ler("/api/usuarios/me", contaSchema);
  const perfil = await cliente.ler(`/api/usuarios/${id(conta.id)}`, perfilSchema);
  return { id: conta.id, username: conta.username, nome: conta.nome, avatarUrl: absoluteUrl(apiUrl, perfil.foto?.url) || null };
}

export async function carregarPaginaFeed(
  cliente: ClienteApi,
  ctx: MapperContext,
  euId: string,
  tab: FeedTab,
  cursor: string | null,
): Promise<PaginaFeed> {
  const caminho = `/api/feed?aba=${abas[tab]}&limite=${FEED_POR_PAGINA}${cursor ? `&cursor=${id(cursor)}` : ""}`;
  const pagina = await cliente.ler(caminho, mealPageSchema);
  return { itens: pagina.itens.map((dto) => viewFromApi(dto, ctx, euId)), proximoCursor: pagina.proximoCursor };
}

/** Post + 1ª página de comentários (do mais antigo ao mais novo). null = não existe ou saiu pela moderação. */
export async function carregarMeal(cliente: ClienteApi, ctx: MapperContext, eu: Eu, mealId: string): Promise<MealDetail | null> {
  try {
    const [dto, comentarios] = await Promise.all([
      cliente.ler(`/api/meals/${id(mealId)}`, mealSchema),
      cliente.ler(`/api/meals/${id(mealId)}/comentarios?limite=${COMENTARIOS_NO_POST}`, comentarioPageSchema),
    ]);
    const view = viewFromApi(dto, ctx, eu.id);
    const comments = comentarios.itens.map((c) => commentFromApi(c, ctx.now));
    return { ...view, meal: { ...view.meal, comments }, viewerAvatarUrl: eu.avatarUrl };
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null;
    throw erro;
  }
}
