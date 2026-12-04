import { useLocalSearchParams } from "expo-router";
import { NewRestaurantScreen } from "@/features/review/new-restaurant-screen";

export default function Screen() {
  // O nome vem do que a pessoa digitou na busca ("Adicionar “aka”"). Vindo de uma sugestão do Google, chegam
  // também o id do lugar e o token da busca, para a API ligar o restaurante novo a ele.
  const { nome, googlePlaceId, tokenSessao } = useLocalSearchParams<{
    nome?: string;
    googlePlaceId?: string;
    tokenSessao?: string;
  }>();
  const google = googlePlaceId && tokenSessao ? { googlePlaceId, tokenSessao } : undefined;
  return <NewRestaurantScreen termo={nome ?? ""} google={google} />;
}
