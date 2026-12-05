import { StyleSheet, View } from "react-native";
import { space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { BottomSheet } from "@/ui/bottom-sheet";
import { Button } from "@/ui/button";

type Props = {
  visible: boolean;
  /** "Sim" usa o GPS (a API troca o ponto do Google se estiver perto); "Não" fica com o endereço do Google. */
  onAnswer: (sim: boolean) => void;
};

/**
 * E5: ao abrir "Adicionar restaurante" a partir de uma sugestão do Google. Fechar sem responder (toque fora ou o
 * voltar do Android) conta como "Não": a localização só é pedida depois de um "Sim".
 */
export function HereNowSheet({ visible, onAnswer }: Props) {
  return (
    <BottomSheet visible={visible} title="Você está no restaurante agora?" onClose={() => onAnswer(false)}>
      <AppText variant="reviewHint" tone="muted">
        Se estiver, usamos sua localização para marcar o lugar com precisão.
      </AppText>
      <View style={styles.actions}>
        <Button label="Sim, estou aqui" onPress={() => onAnswer(true)} accessibilityHint="Usa sua localização agora" />
        <Button
          label="Não"
          variant="outline"
          onPress={() => onAnswer(false)}
          accessibilityHint="Usa o endereço do Google Maps"
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space[8], marginTop: space[8] },
});
