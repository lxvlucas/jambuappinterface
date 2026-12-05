// No site não há mapa (o Google Maps do app é nativo): a caixa mostra o endereço, a atribuição e "Trocar ponto".
// Sem o logo do mapa, a atribuição do endereço ("Google Maps") aparece em texto logo abaixo dele.
import { memo } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { radius, space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import type { MapPreviewProps } from "./map-preview";
import { ALTURA_MINIATURA, linhaEndereco, PINO_MINIATURA as PINO, rotuloMiniatura } from "./map-view-state";

export const MapPreview = memo(function MapPreview({
  endereco,
  atribuicao,
  buscandoEndereco,
  onPress,
}: MapPreviewProps) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotuloMiniatura(endereco)}
      style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <Icon name="map-pin-fill" size={PINO.largura} height={PINO.altura} />
      <AppText variant="reviewBadge" numberOfLines={2} style={styles.texto}>
        {linhaEndereco(endereco, buscandoEndereco) ?? "Ponto marcado no mapa"}
      </AppText>
      {endereco && atribuicao ? (
        <AppText variant="reviewHint" tone="muted">
          {atribuicao}
        </AppText>
      ) : null}
      <AppText variant="reviewAction" tone="action">
        Trocar ponto
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  box: {
    height: ALTURA_MINIATURA,
    borderRadius: radius[16],
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space[8],
    padding: space[12],
  },
  texto: { textAlign: "center" },
});
