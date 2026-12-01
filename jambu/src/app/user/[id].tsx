import { useLocalSearchParams } from "expo-router";
import { ProfileScreen } from "@/features/profile/profile-screen";

export default function Screen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProfileScreen userId={id} />;
}
