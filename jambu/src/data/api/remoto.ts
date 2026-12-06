// Leituras da API para as telas (fase 5a): funções puras que recebem o cliente e devolvem o formato que as telas
// já usam (MealView, MealDetail). Os hooks em src/data/*-queries.ts só as embrulham no TanStack Query.
import type { FeedTab } from "@/domain/feed";
import type { Meal, Person, Restaurant } from "@/domain/jambu";
import type { MealSort } from "@/domain/meals";
import type { ClienteApi } from "./cliente";
import { ErroApi } from "./http";
import { absoluteUrl, commentFromApi, mealFromApi, personFromProfile, restaurantFromResponse, type MapperContext } from "./mappers";
import {
  comentarioPageSchema,
  contaSchema,
  mealPageSchema,
  mealSchema,
  perfilSchema,
  restauranteSchema,
  type MealDto,
} from "./schemas";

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
/** Perfil: cabeçalho em ["profile", id] e posts em ["profile", id, "meals"] (invalidar o perfil pega os dois). */
export const profileKeys = {
  all: ["profile"] as const,
  user: (id: string) => ["profile", id] as const,
  meals: (id: string) => ["profile", id, "meals"] as const,
};
export const restaurantKeys = {
  all: ["restaurant"] as const,
  detail: (id: string) => ["restaurant", id] as const,
  meals: (id: string, sort: MealSort) => ["restaurant", id, "meals", sort] as const,
};
export const mealKeys = {
  all: ["meal"] as const,
  detail: (id: string) => ["meal", id] as const,
};

export type Profile = {
  person: Person;
  /** É o perfil de quem está usando o app (aba Perfil). */
  mine: boolean;
  /** Eu sigo esta pessoa. */
  following: boolean;
  /** Meals da pessoa, mais recentes primeiro (as páginas já carregadas). */
  meals: Meal[];
  followers: number;
  followingCount: number;
  /** Total de posts (da API, não só os carregados). */
  postsCount: number;
};
export type ProfileHeader = Omit<Profile, "meals">;
export type RestaurantSummary = { reviews: number; dishes: number; average: number | null };
export type RestaurantPage = { restaurant: Restaurant; meals: Meal[]; saved: boolean; summary: RestaurantSummary };
export type RestaurantHeader = Omit<RestaurantPage, "meals">;
export type PaginaMeals = { itens: Meal[]; proximoCursor: string | null };

const FEED_POR_PAGINA = 20;
/** Grades de 3 colunas: 7 linhas por página. */
const GRADE_POR_PAGINA = 21;
const ordens: Record<MealSort, "RECENTES" | "ANTIGAS" | "CURTIDAS"> = { recent: "RECENTES", oldest: "ANTIGAS", liked: "CURTIDAS" };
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
  return nuloSe404(async () => {
    const [dto, comentarios] = await Promise.all([
      cliente.ler(`/api/meals/${id(mealId)}`, mealSchema),
      cliente.ler(`/api/meals/${id(mealId)}/comentarios?limite=${COMENTARIOS_NO_POST}`, comentarioPageSchema),
    ]);
    const view = viewFromApi(dto, ctx, eu.id);
    const comments = comentarios.itens.map((c) => commentFromApi(c, ctx.apiUrl, ctx.now));
    return { ...view, meal: { ...view.meal, comments }, viewerAvatarUrl: eu.avatarUrl };
  });
}

const nuloSe404 = async <T>(carregar: () => Promise<T>): Promise<T | null> => {
  try {
    return await carregar();
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null;
    throw erro;
  }
};

async function paginaDeMeals(cliente: ClienteApi, ctx: MapperContext, caminho: string): Promise<PaginaMeals> {
  const pagina = await cliente.ler(caminho, mealPageSchema);
  return { itens: pagina.itens.map((dto) => mealFromApi(dto, ctx).meal), proximoCursor: pagina.proximoCursor };
}

/** Cabeçalho do perfil ("me" = o meu). null = a pessoa não existe. */
export function carregarPerfil(cliente: ClienteApi, ctx: MapperContext, eu: Eu, userId: string | "me"): Promise<ProfileHeader | null> {
  const alvo = userId === "me" ? eu.id : userId;
  return nuloSe404(async () => {
    const dto = await cliente.ler(`/api/usuarios/${id(alvo)}`, perfilSchema);
    const mine = dto.id === eu.id;
    return {
      person: personFromProfile(dto, ctx.apiUrl),
      mine,
      following: !mine && dto.seguidoPorMim,
      followers: dto.seguidores,
      followingCount: dto.seguindo,
      postsCount: dto.quantidadeMeals,
    };
  });
}

export function carregarPostsDoPerfil(cliente: ClienteApi, ctx: MapperContext, userId: string, cursor: string | null) {
  return paginaDeMeals(cliente, ctx, `/api/usuarios/${id(userId)}/meals?limite=${GRADE_POR_PAGINA}${cursor ? `&cursor=${id(cursor)}` : ""}`);
}

/** Cabeçalho do restaurante: o resumo vem da API (decisão 5: a nota é a notaMedia). null = não existe. */
export function carregarRestaurante(cliente: ClienteApi, restauranteId: string): Promise<RestaurantHeader | null> {
  return nuloSe404(async () => {
    const dto = await cliente.ler(`/api/restaurantes/${id(restauranteId)}`, restauranteSchema);
    return {
      restaurant: restaurantFromResponse(dto),
      saved: dto.salvoPorMim,
      summary: { reviews: dto.quantidadeAvaliacoes, dishes: dto.quantidadePratos, average: dto.notaMedia },
    };
  });
}

/** Posts do restaurante já na ordem do filtro (a API ordena: vale para todos os posts, não só os carregados). */
export function carregarPostsDoRestaurante(
  cliente: ClienteApi,
  ctx: MapperContext,
  restauranteId: string,
  sort: MealSort,
  cursor: string | null,
) {
  const caminho = `/api/restaurantes/${id(restauranteId)}/meals?ordem=${ordens[sort]}&limite=${GRADE_POR_PAGINA}${cursor ? `&cursor=${id(cursor)}` : ""}`;
  return paginaDeMeals(cliente, ctx, caminho);
}
