import { useLocalSearchParams } from "expo-router";
import { ListScreen } from "@/features/eatlist/list-screen";

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ListScreen id={id} />;
}
