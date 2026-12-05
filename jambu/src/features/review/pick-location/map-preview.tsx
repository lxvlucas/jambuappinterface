// Miniatura do ponto confirmado (Figma, seção 08, frame B3): mapa estático no ponto, pino no centro, endereço em
// cima e "Trocar ponto" embaixo. A caixa inteira é o botão que reabre o "Onde fica?" no mesmo ponto.
// No Android o mapa é lite mode (um bitmap do Maps SDK, mesmo carregamento gratuito do mapa normal); no iOS os gestos
// ficam desligados. O mapa não recebe toques (pointerEvents="none"): no lite mode o toque abriria o app do Google Maps.
// O logo do Google que o SDK desenha no canto inferior esquerdo é a atribuição: nada pode cobri-lo.
import { memo, useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import MapView, { PROVIDER_GOOGLE } from "react-native-maps";
import { useJambuTheme } from "@/design/theme";
import { radius, space } from "@/design/tokens";
import type { Ponto } from "@/features/review/new-restaurant-form";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import {
  ALTURA_MINIATURA,
  linhaEndereco,
  PINO_MINIATURA as PINO,
  regiaoMiniatura,
  rotuloMiniatura,
} from "./map-view-state";

export type MapPreviewProps = {
  ponto: Ponto;
  /** Rua e bairro do Google (só exibido); null quando não há ou ainda não chegou. */
  endereco: string | null;
  /** Atribuição do endereço ("Google Maps"). No Android o logo do mapa já cumpre; o web mostra o texto. */
  atribuicao: string | null;
  buscandoEndereco: boolean;
  onPress: () => void;
};

export const MapPreview = memo(function MapPreview({ ponto, endereco, buscandoEndereco, onPress }: MapPreviewProps) {
  const { colors } = useJambuTheme();
  const { latitude, longitude } = ponto;
  // Região nova só quando o ponto muda: digitar o nome não move nem recarrega o mapa.
  const regiao = useMemo(() => regiaoMiniatura({ latitude, longitude }), [latitude, longitude]);
  const linha = linhaEndereco(endereco, buscandoEndereco);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={rotuloMiniatura(endereco)}
      style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <MapView
          style={StyleSheet.absoluteFill}
          provider={PROVIDER_GOOGLE}
          liteMode
          region={regiao}
          scrollEnabled={false}
          zoomEnabled={false}
          rotateEnabled={false}
          pitchEnabled={false}
          toolbarEnabled={false}
        />
      </View>
      <View pointerEvents="none" style={styles.pinLayer}>
        <View style={styles.pin}>
          <Icon name="map-pin-fill" size={PINO.largura} height={PINO.altura} />
        </View>
      </View>
      {linha ? (
        <View pointerEvents="none" style={[styles.endereco, { backgroundColor: colors.glass.android }]}>
          <AppText variant="reviewBadge" numberOfLines={1}>
            {linha}
          </AppText>
        </View>
      ) : null}
      <View pointerEvents="none" style={[styles.trocar, { backgroundColor: colors.action }]}>
        <AppText variant="reviewBadge" tone="onAction">
          Trocar ponto
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // A caixa toda (150 px) é o alvo do toque: a pílula é só o rótulo visível.
  box: { height: ALTURA_MINIATURA, borderRadius: radius[16], borderWidth: 1, overflow: "hidden" },
  pinLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  // Sobe meio pino: a ponta de baixo marca o centro, como no "Onde fica?".
  pin: { transform: [{ translateY: -PINO.altura / 2 }] },
  endereco: {
    position: "absolute",
    top: space[12],
    left: space[12],
    maxWidth: "80%",
    paddingHorizontal: space[8],
    paddingVertical: space[4],
    borderRadius: radius.full,
  },
  trocar: {
    position: "absolute",
    right: space[12],
    bottom: space[12],
    paddingHorizontal: space[12],
    paddingVertical: space[8],
    borderRadius: radius.full,
  },
});
