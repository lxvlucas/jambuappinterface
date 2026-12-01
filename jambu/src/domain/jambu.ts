export interface Person {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  bio: string;
}
export interface Restaurant {
  id: string;
  name: string;
  category: string;
  location: string;
}
/** Tamanho original da foto, em pixels. Dá a proporção (3:4, 4:3, 16:9, 9:16, 1:1…) sem carregar a imagem. */
export interface PhotoSize {
  width: number;
  height: number;
}
export interface Dish {
  id: string;
  name: string;
  imageUrl: string;
  price: number | null;
  rating: number;
  /** Ausente quando não se sabe (fotos antigas das fixtures: a proporção vem do próprio asset). */
  photo?: PhotoSize;
}
export interface Comment {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  text: string;
  timeAgo: string;
  parentId?: string | null;
}
/** Notificação crua, como a API vai mandar; o agrupamento de curtidas é regra do app (domain/notifications.ts). */
export interface JambuNotification {
  id: string;
  kind: "like" | "comment" | "reply" | "follow";
  actor: Person;
  createdAt: string;
  read: boolean;
  /** Post curtido/comentado (like, comment, reply). */
  mealId?: string;
  /** Trecho do comentário (comment, reply). */
  text?: string;
}
export type ReviewMark = { start: number; end: number } & (
  | { type: "bold" | "italic" }
  | { type: "link"; url: string }
  | { type: "dish"; dishId: string }
);
export interface ReviewDocument {
  text: string;
  marks: ReviewMark[];
}
export interface Meal {
  id: string;
  createdAt: string;
  timeAgo: string;
  user: Person;
  restaurant: Restaurant;
  dishes: Dish[];
  review: string;
  reviewMarks?: ReviewMark[];
  choiceDishId: string | null;
  stats: {
    likesCount: number;
    commentsCount: number;
    savesCount: number;
    sharesCount: number;
  };
  comments: Comment[];
}
export interface SavedCollection {
  id: string;
  title: string;
  owner: Person;
  description: string;
  mealIds: string[];
  /** Restaurantes da lista (o Figma mostra listas com meals e restaurantes). */
  restaurantIds: string[];
  /** Foto escolhida para a capa; sem ela, a capa sai dos itens (domain/lists.ts). */
  coverUrl?: string | null;
}
/** Lista nova, já com os itens escolhidos em "Escolher posts". */
export interface NewCollection {
  title: string;
  description: string;
  coverUrl: string | null;
  mealIds: string[];
  restaurantIds: string[];
}
export interface ReviewDraft {
  restaurantId: string;
  dishes: Dish[];
  review: string;
  reviewMarks?: ReviewMark[];
  choiceDishId: string | null;
}
export interface JambuSnapshot {
  currentUser: Person;
  people: Person[];
  restaurants: Restaurant[];
  collections: SavedCollection[];
  meals: Meal[];
  likedIds: string[];
  savedMealIds: string[];
  followedIds: string[];
  savedRestaurantIds: string[];
  savedCollectionIds: string[];
  notifications: JambuNotification[];
}
export interface JambuRepository {
  getSnapshot(): JambuSnapshot;
  subscribe(listener: () => void): () => void;
  publish(draft: ReviewDraft): Promise<string>;
  addComment(mealId: string, text: string, parentId?: string): Promise<void>;
  toggleLike(id: string): Promise<void>;
  toggleMeal(id: string): Promise<void>;
  toggleFollow(id: string): Promise<void>;
  toggleRestaurant(id: string): Promise<void>;
  toggleCollection(id: string): Promise<void>;
  /** Cria uma lista minha, vazia; devolve o id. */
  createCollection(input: NewCollection): Promise<string>;
  /** Adiciona no fim de uma lista minha; o que já está nela é ignorado. */
  addToCollection(id: string, items: { mealIds: string[]; restaurantIds: string[] }): Promise<void>;
  /** "Marcar como lidas" (Notificações). */
  markNotificationsRead(): Promise<void>;
}
export const normalizeSearch = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
export const formatRating = (rating: number) =>
  rating.toFixed(1).replace(".", ",");
/** Média da meal no medidor Overall: sempre 2 casas. A conta não arredonda, só a exibição. */
export const formatMealRating = (average: number) =>
  average.toFixed(2).replace(".", ",");
/** Média das notas dos pratos (sem arredondar). Sem pratos, não há média: null. */
export const averageRating = (meal: Meal): number | null =>
  meal.dishes.length === 0
    ? null
    : meal.dishes.reduce((sum, dish) => sum + dish.rating, 0) / meal.dishes.length;
export const starFractions = (rating: number) =>
  Array.from({ length: 5 }, (_, index) =>
    Math.max(0, Math.min(1, rating - index)),
  );
// Limites da API (MealRequest / DishRequest, decisão 7 de 01/12): até 50 pratos por meal — uma foto por
// prato —, nome do prato até 150 e crítica até 10.000 caracteres.
export const maxDishes = 50;
export const maxDishName = 150;
export const maxReview = 10_000;

/** Nota de prato válida: de meia a cinco estrelas, de meia em meia. */
export const isDishRating = (rating: number) =>
  Number.isFinite(rating) && rating >= 0.5 && rating <= 5 && Number.isInteger(rating * 2);

/**
 * Motivo para o rascunho ainda não poder ser publicado, ou null. A ordem é a da tela: primeiro o
 * restaurante e os pratos, por último a crítica — o motivo aparece acima do botão desabilitado.
 */
export function validateReview(draft: ReviewDraft): string | null {
  if (!draft.restaurantId) return "Escolha o restaurante para continuar.";
  if (!draft.dishes.length) return "Adicione pelo menos um prato com foto e nota.";
  if (draft.dishes.length > maxDishes)
    return `Você pode avaliar até ${maxDishes} pratos por publicação.`;
  if (new Set(draft.dishes.map((dish) => dish.id)).size !== draft.dishes.length)
    return "Cada prato precisa de um identificador próprio.";
  if (
    draft.dishes.some(
      (d) => !d.name.trim() || d.name.trim().length > maxDishName || !d.imageUrl || !isDishRating(d.rating),
    )
  )
    return "Cada prato precisa de foto, nome e nota de meia a cinco estrelas.";
  if (draft.choiceDishId && !draft.dishes.some((d) => d.id === draft.choiceDishId))
    return "Escolha um dos pratos da publicação para o selo.";
  if (!draft.review.trim()) return "Escreva a crítica para compartilhar.";
  if (draft.review.length > maxReview) return "Sua crítica pode ter até 10.000 caracteres.";
  return null;
}
