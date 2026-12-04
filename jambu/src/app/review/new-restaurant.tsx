import { useLocalSearchParams } from "expo-router";
import { NewRestaurantScreen } from "@/features/review/new-restaurant-screen";

export default function Screen() {
  // O nome vem do que a pessoa digitou na busca ("Adicionar “aka”").
  const { nome } = useLocalSearchParams<{ nome?: string }>();
  return <NewRestaurantScreen termo={nome ?? ""} />;
}
