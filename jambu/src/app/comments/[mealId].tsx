import { useLocalSearchParams } from "expo-router";
import { CommentsSheet } from "@/features/meal/comments-sheet";

export default function Screen() {
  const { mealId } = useLocalSearchParams<{ mealId: string }>();
  return <CommentsSheet mealId={mealId} />;
}
