import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { JambuSnapshot, Meal, NewCollection, Person, Restaurant, SavedCollection } from "@/domain/jambu";
import { listCover, type ListCover } from "@/domain/lists";
import { mealCover, restaurantSummary } from "@/domain/meals";
import { repository } from "./repository";

export const eatlistKeys = {
  all: ["eatlist"] as const,
  list: (id: string) => ["eatlist", "list", id] as const,
  picker: ["eatlist", "picker"] as const,
};
export const exploreKeys = { all: ["explore"] as const };

const recentFirst = (a: Meal, b: Meal) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

/** Restaurante salvo/listado: dados + capa (foto da meal mais recente lá) + resumo das avaliações. */
export type RestaurantRow = {
  restaurant: Restaurant;
  coverUrl: string | null;
  reviews: number;
  average: number | null;
};

function restaurantRow(state: JambuSnapshot, restaurant: Restaurant): RestaurantRow {
  const meals = state.meals.filter((meal) => meal.restaurant.id === restaurant.id).sort(recentFirst);
  const summary = restaurantSummary(meals);
  const cover = meals.map(mealCover).find(Boolean) ?? null;
  return { restaurant, coverUrl: cover?.imageUrl ?? null, reviews: summary.reviews, average: summary.average };
}

export type ListRow = {
  collection: SavedCollection;
  mealCount: number;
  restaurantCount: number;
  /** Capa: foto escolhida, 1ª meal ou grade das 4 primeiras (domain/lists.ts). */
  cover: ListCover;
};

function listRow(state: JambuSnapshot, collection: SavedCollection): ListRow {
  const meals = collection.mealIds.map((id) => state.meals.find((meal) => meal.id === id)).filter((meal): meal is Meal => !!meal);
  const restaurants = collection.restaurantIds
    .map((id) => state.restaurants.find((place) => place.id === id))
    .filter((place): place is Restaurant => !!place);
  const photos = (urls: (string | null | undefined)[]) => urls.filter((url): url is string => !!url);
  const cover = listCover({
    photo: collection.coverUrl ?? null,
    meals: photos(meals.map((meal) => mealCover(meal)?.imageUrl)),
    restaurants: photos(restaurants.map((place) => restaurantRow(state, place).coverUrl)),
  });
  return { collection, mealCount: meals.length, restaurantCount: restaurants.length, cover };
}

export type Eatlist = { lists: ListRow[]; meals: Meal[]; restaurants: RestaurantRow[] };

async function loadEatlist(): Promise<Eatlist> {
  const state = repository.getSnapshot();
  // Listas: as minhas e as de outras pessoas que eu salvei.
  const lists = state.collections
    .filter((collection) => collection.owner.id === state.currentUser.id || state.savedCollectionIds.includes(collection.id))
    .map((collection) => listRow(state, collection));
  const meals = state.meals.filter((meal) => state.savedMealIds.includes(meal.id)).sort(recentFirst);
  const restaurants = state.restaurants
    .filter((place) => state.savedRestaurantIds.includes(place.id))
    .map((place) => restaurantRow(state, place));
  return { lists, meals, restaurants };
}

/** Aba Eatlist: listas, meals salvas e restaurantes salvos. */
export function useEatlist() {
  return useQuery({ queryKey: eatlistKeys.all, queryFn: loadEatlist });
}

export type ListDetail = { collection: SavedCollection; mine: boolean; cover: ListCover; meals: Meal[]; restaurants: RestaurantRow[] };

async function loadList(id: string): Promise<ListDetail | null> {
  const state = repository.getSnapshot();
  const collection = state.collections.find((item) => item.id === id);
  if (!collection) return null;
  return {
    collection,
    mine: collection.owner.id === state.currentUser.id,
    cover: listRow(state, collection).cover,
    meals: collection.mealIds.map((mealId) => state.meals.find((meal) => meal.id === mealId)).filter((meal): meal is Meal => !!meal),
    restaurants: collection.restaurantIds
      .map((placeId) => state.restaurants.find((place) => place.id === placeId))
      .filter((place): place is Restaurant => !!place)
      .map((place) => restaurantRow(state, place)),
  };
}

/** Tela da lista. null em `data` = lista não encontrada. */
export function useList(id: string) {
  return useQuery({ queryKey: eatlistKeys.list(id), queryFn: () => loadList(id) });
}

/** O que dá para pôr numa lista: meus posts e o que salvei (posts e restaurantes). */
export type PickerData = { mine: Meal[]; savedMeals: Meal[]; savedRestaurants: RestaurantRow[] };

async function loadPicker(): Promise<PickerData> {
  const state = repository.getSnapshot();
  return {
    mine: state.meals.filter((meal) => meal.user.id === state.currentUser.id).sort(recentFirst),
    savedMeals: state.meals.filter((meal) => state.savedMealIds.includes(meal.id)).sort(recentFirst),
    savedRestaurants: state.restaurants
      .filter((place) => state.savedRestaurantIds.includes(place.id))
      .map((place) => restaurantRow(state, place)),
  };
}

/** Dados do "Escolher posts" (criar lista e adicionar à lista). */
export function usePickerData() {
  return useQuery({ queryKey: eatlistKeys.picker, queryFn: loadPicker });
}

/** Cria uma lista minha já com os itens escolhidos. Devolve o id para abrir a lista nova. */
export function useCreateList() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: NewCollection) => repository.createCollection(input),
    onSuccess: () => client.invalidateQueries({ queryKey: eatlistKeys.all }),
  });
}

/** Adiciona itens no fim de uma lista minha. */
export function useAddToList(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (items: { mealIds: string[]; restaurantIds: string[] }) => repository.addToCollection(id, items),
    onSuccess: () => client.invalidateQueries({ queryKey: eatlistKeys.all }),
  });
}

export type ExploreData = { meals: Meal[]; restaurants: RestaurantRow[]; people: Person[] };

async function loadExplore(): Promise<ExploreData> {
  const state = repository.getSnapshot();
  return {
    meals: state.meals,
    restaurants: state.restaurants.map((place) => restaurantRow(state, place)),
    // Quem está usando o app não aparece em "Pessoas para seguir" nem na busca de pessoas.
    people: state.people.filter((person) => person.id !== state.currentUser.id),
  };
}

/** Dados do Explorar (a tela calcula "em alta" e a busca, que são regras puras). */
export function useExploreData() {
  return useQuery({ queryKey: exploreKeys.all, queryFn: loadExplore });
}
