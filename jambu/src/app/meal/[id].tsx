import { useLocalSearchParams } from "expo-router";
import { MealScreen } from "@/features/meal/meal-screen";

export default function Screen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  return <MealScreen id={id} backLabel={from ?? "Voltar"} />;
}
