// DTO da API → ViewModel das telas (fase 3b). As telas não mudam: continuam lendo Meal, Person,
// Restaurant e Dish de src/domain/jambu.ts. Funções puras: a URL da API e o "agora" vêm de fora.
import type { Comment, Dish, Meal, Person, Restaurant, ReviewDraft, ReviewMark } from "@/domain/jambu";
import { timeAgo } from "@/features/feed/time-ago";
import type { components } from "./schema";
import type { ComentarioDto, MealDto, PerfilDto, RestauranteDto, RestauranteResumoDto } from "./schemas";

type Schemas = components["schemas"];
export type MealRequest = Schemas["MealRequest"];

export type MapperContext = {
  /** Base da API (EXPO_PUBLIC_API_URL); as fotos vêm como caminho relativo ("/api/fotos/…"). */
  apiUrl: string;
  /** Instante de referência do "há 3h" (Date.now() por padrão). */
  now?: number;
};

const categorias: Record<NonNullable<Schemas["RestauranteCard"]["categoria"]>, string> = {
  RESTAURANTE: "Restaurante",
  CAFE: "Café",
  PADARIA: "Padaria",
  BAR: "Bar",
  LANCHONETE: "Lanchonete",
  SORVETERIA: "Sorveteria",
};

/** Caminho da API → URL absoluta; sem foto (pendente ou ausente), string vazia, como as telas já tratam. */
export function absoluteUrl(apiUrl: string, path: string | null | undefined): string {
  if (!path) return "";
  return `${apiUrl.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function marksFromApi(marks: MealDto["reviewMarks"]): ReviewMark[] {
  const result: ReviewMark[] = [];
  for (const mark of marks) {
    const range = { start: mark.start, end: mark.end };
    if (mark.type === "link") {
      if (mark.url) result.push({ ...range, type: "link", url: mark.url });
    } else if (mark.type === "dish") {
      if (mark.dishId) result.push({ ...range, type: "dish", dishId: mark.dishId });
    } else {
      result.push({ ...range, type: mark.type });
    }
  }
  return result;
}

function dishFromApi(dish: MealDto["dishes"][number], apiUrl: string): Dish {
  const base: Dish = {
    id: dish.id,
    name: dish.nome,
    imageUrl: absoluteUrl(apiUrl, dish.foto?.url),
    price: dish.preco,
    rating: dish.nota,
  };
  return dish.foto ? { ...base, photo: { width: dish.foto.largura, height: dish.foto.altura } } : base;
}

function restaurantFromApi(restaurante: MealDto["restaurante"]): Restaurant {
  return {
    id: restaurante.id,
    name: restaurante.nome ?? "",
    category: restaurante.categoria ? categorias[restaurante.categoria] : "",
    location: restaurante.bairro ?? "",
  };
}

/** Restaurante (página ou resultado da busca) → Restaurant das telas. O local é o bairro; sem bairro, o endereço. */
export function restaurantFromResponse(dto: RestauranteDto | RestauranteResumoDto): Restaurant {
  return {
    id: dto.id,
    name: dto.nome ?? "",
    category: dto.categoria ? categorias[dto.categoria] : "",
    location: dto.bairro ?? dto.endereco ?? "",
  };
}

/** Card único de Meal → Meal das telas, mais o que depende de quem lê (curtida e seguimento). */
export function mealFromApi(dto: MealDto, { apiUrl, now = Date.now() }: MapperContext) {
  const meal: Meal = {
    id: dto.id,
    createdAt: dto.publicadaEm,
    timeAgo: timeAgo(dto.publicadaEm, now),
    user: {
      id: dto.autor.id,
      name: dto.autor.nome,
      username: dto.autor.username,
      avatarUrl: absoluteUrl(apiUrl, dto.autor.avatar?.url),
      bio: "",
    },
    restaurant: restaurantFromApi(dto.restaurante),
    dishes: dto.dishes.map((dish) => dishFromApi(dish, apiUrl)),
    review: dto.review ?? "",
    reviewMarks: marksFromApi(dto.reviewMarks),
    choiceDishId: dto.choiceDishId,
    // A API não conta quem salvou nem compartilhamentos: o card mostra só o que é de quem lê (`savedByMe`).
    stats: { likesCount: dto.curtidas, commentsCount: dto.comentarios, savesCount: 0, sharesCount: 0 },
    comments: [],
  };
  return { meal, likedByMe: dto.curtidaPorMim, savedByMe: dto.salvaPorMim, followingAuthor: dto.seguindoAutor };
}

/** Comentário da API → Comment das telas. Foto de quem comenta: a miniatura (o avatar é pequeno); sem foto, vazio. */
export function commentFromApi(dto: ComentarioDto, apiUrl: string, now: number = Date.now()): Comment {
  return {
    id: dto.id,
    name: dto.autor.nome,
    username: dto.autor.username,
    avatarUrl: absoluteUrl(apiUrl, dto.autor.avatar?.urlMiniatura),
    text: dto.texto,
    timeAgo: timeAgo(dto.criadoEm, now),
    parentId: null,
  };
}

/** Perfil público → Person (nome, bio e foto aprovada). */
export function personFromProfile(dto: PerfilDto, apiUrl: string): Person {
  return { id: dto.id, name: dto.nome, username: dto.username, avatarUrl: absoluteUrl(apiUrl, dto.foto?.url), bio: dto.bio };
}

/**
 * Rascunho → pedido de publicação. `fotos`: id local do prato → id da foto já enviada (POST /api/fotos).
 * O Choice e as marcas "dish" vão pela posição do prato (o prato novo ainda não tem id na API). Com marcas,
 * a API recusa crítica com espaço nas pontas: aqui ela é aparada e as marcas são deslocadas junto.
 */
export function mealRequestFromDraft(draft: ReviewDraft, fotos: Readonly<Record<string, string>>): MealRequest {
  const dishes = draft.dishes.map((dish) => {
    const fotoId = fotos[dish.id];
    if (!fotoId) throw new Error(`Envie a foto do prato "${dish.name}" antes de publicar.`);
    return dish.price === null
      ? { nome: dish.name.trim(), nota: dish.rating, fotoId }
      : { nome: dish.name.trim(), nota: dish.rating, preco: dish.price, fotoId };
  });
  const lead = draft.review.length - draft.review.trimStart().length;
  const review = draft.review.trim();
  const marks: NonNullable<MealRequest["reviewMarks"]> = [];
  for (const mark of draft.reviewMarks ?? []) {
    const start = Math.max(0, mark.start - lead);
    const end = Math.min(review.length, mark.end - lead);
    if (end <= start) continue;
    if (mark.type === "dish") {
      const dishIndex = draft.dishes.findIndex((dish) => dish.id === mark.dishId);
      if (dishIndex >= 0) marks.push({ type: "dish", start, end, dishIndex });
    } else if (mark.type === "link") {
      marks.push({ type: "link", start, end, url: mark.url });
    } else {
      marks.push({ type: mark.type, start, end });
    }
  }
  const choiceDishIndex = draft.choiceDishId ? draft.dishes.findIndex((dish) => dish.id === draft.choiceDishId) : -1;
  return {
    restauranteId: draft.restaurantId,
    dishes,
    ...(review ? { review } : {}),
    ...(marks.length ? { reviewMarks: marks } : {}),
    ...(choiceDishIndex >= 0 ? { choiceDishIndex } : {}),
  };
}
