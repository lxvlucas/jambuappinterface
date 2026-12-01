import { useLocalSearchParams } from "expo-router";
import { RestaurantScreen } from "@/features/review/restaurant-screen";
import { StartAtRestaurant } from "@/features/review/start-at-restaurant";

export default function Screen() {
  // Vindo de "Avaliar aqui" (página do restaurante): pula a escolha do restaurante.
  const { restaurantId } = useLocalSearchParams<{ restaurantId?: string }>();
  if (restaurantId) return <StartAtRestaurant restaurantId={restaurantId} />;
  return <RestaurantScreen />;
}
