// No site não há mapa (o Google Maps do app é nativo): fica a orientação de usar o GPS.
import { Modal, StyleSheet, View } from "react-native";
import { space, radius } from "@/design/tokens";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import type { PickLocationModalProps } from "./pick-location-modal";

export function PickLocationModal({ visible, onClose }: PickLocationModalProps) {
  const { colors } = useJambuTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.scrim, { backgroundColor: colors.scrim }]}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <AppText variant="reviewBody">No site, use “Estou no restaurante agora”.</AppText>
          <Button label="Fechar" variant="outline" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: "center", justifyContent: "center", padding: space[24] },
  card: { width: "100%", maxWidth: 400, padding: space[24], gap: space[16], borderRadius: radius[24] },
});
