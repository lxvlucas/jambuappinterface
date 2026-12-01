import { useLocalSearchParams } from "expo-router";
import { RestaurantScreen } from "@/features/restaurant/restaurant-screen";

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RestaurantScreen id={id} />;
}
