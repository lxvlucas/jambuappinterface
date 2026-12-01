import { Stack } from "expo-router";
import { Stack as JsStack, TransitionPresets } from "expo-router/js-stack";
import { Platform } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { ReviewDraftProvider } from "@/features/review/review-draft-context";

// Fluxo de avaliação: restaurante → fotos → prato → crítica → publicar.
// Cada passo é uma tela desta pilha (apresentada como modal pela raiz) e todas dividem o rascunho.
// Mesma regra da raiz: pilha nativa no iOS; no Android, a pilha em JS com o deslize do iOS.
export default function ReviewLayout() {
  const { colors } = useJambuTheme();
  return (
    <ReviewDraftProvider>
      {Platform.OS === "android" ? (
        <JsStack
          screenOptions={{
            headerShown: false,
            ...TransitionPresets.SlideFromRightIOS,
            cardStyle: { backgroundColor: colors.background },
          }}
        />
      ) : (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
      )}
    </ReviewDraftProvider>
  );
}
