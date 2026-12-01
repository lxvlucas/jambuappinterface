import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Meal, Person, Restaurant } from "@/domain/jambu";
import { peopleStats } from "./fixtures/people-stats";
import { repository } from "./repository";

export const profileKeys = {
  all: ["profile"] as const,
  user: (id: string) => ["profile", id] as const,
};
export const restaurantKeys = {
  all: ["restaurant"] as const,
  detail: (id: string) => ["restaurant", id] as const,
};

export type Profile = {
  person: Person;
  /** É o perfil de quem está usando o app (aba Perfil). */
  mine: boolean;
  /** Eu sigo esta pessoa. */
  following: boolean;
  /** Meals da pessoa, mais recentes primeiro. */
  meals: Meal[];
  followers: number;
  followingCount: number;
};

const recentFirst = (a: Meal, b: Meal) => Date.parse(b.createdAt) - Date.parse(a.createdAt);

async function loadProfile(userId: string | "me"): Promise<Profile | null> {
  const state = repository.getSnapshot();
  const id = userId === "me" ? state.currentUser.id : userId;
  const mine = id === state.currentUser.id;
  const meals = state.meals.filter((meal) => meal.user.id === id).sort(recentFirst);
  const person = mine ? state.currentUser : state.people.find((item) => item.id === id) ?? meals[0]?.user;
  if (!person) return null;
  const stats = peopleStats(id);
  return {
    person,
    mine,
    following: state.followedIds.includes(id),
    meals,
    // Seguir alguém soma 1 nos seguidores dele (o número de exemplo é o "antes").
    followers: stats.followers + (!mine && state.followedIds.includes(id) ? 1 : 0),
    followingCount: mine ? state.followedIds.length : stats.following,
  };
}

/** Perfil da pessoa (ou "me": o meu). null em `data` = pessoa não encontrada. */
export function useProfile(userId: string | "me") {
  return useQuery({ queryKey: profileKeys.user(userId), queryFn: () => loadProfile(userId) });
}

export type RestaurantPage = { restaurant: Restaurant; meals: Meal[]; saved: boolean };

async function loadRestaurant(id: string): Promise<RestaurantPage | null> {
  const state = repository.getSnapshot();
  const restaurant = state.restaurants.find((item) => item.id === id);
  if (!restaurant) return null;
  return {
    restaurant,
    meals: state.meals.filter((meal) => meal.restaurant.id === id),
    saved: state.savedRestaurantIds.includes(id),
  };
}

/** Página do restaurante: dados e todas as meals dele (a tela ordena pelos filtros). */
export function useRestaurantPage(id: string) {
  return useQuery({ queryKey: restaurantKeys.detail(id), queryFn: () => loadRestaurant(id) });
}

/** Salvar/remover o restaurante na Eatlist. */
export function useToggleRestaurantSave() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repository.toggleRestaurant(id),
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: restaurantKeys.all }),
        client.invalidateQueries({ queryKey: ["eatlist"] }),
      ]),
  });
}
