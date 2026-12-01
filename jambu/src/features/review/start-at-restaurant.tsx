import { router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { useReviewDraft } from "./review-draft-context";
import { ReviewGlow } from "./review-glow";

const close = () => router.back();

/**
 * "Avaliar aqui" na página do restaurante: o rascunho já nasce com o restaurante e o fluxo abre
 * direto em "Foto do prato". Fechar o sheet fecha a avaliação (não há passo anterior aqui).
 */
export function StartAtRestaurant({ restaurantId }: { restaurantId: string }) {
  const { colors } = useJambuTheme();
  const { dispatch } = useReviewDraft();
  useEffect(() => {
    dispatch({ type: "restaurant", id: restaurantId });
  }, [dispatch, restaurantId]);
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ReviewGlow />
      <PhotoSourceSheet visible onClose={close} />
    </View>
  );
}
