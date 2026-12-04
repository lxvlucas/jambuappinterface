// "Onde fica?" (Figma, seção 08, frame C): a pessoa arrasta o mapa até o restaurante; o pino fica
// fixo no centro e "Confirmar local" envia o centro. Mapa do OpenStreetMap (OpenFreeMap) via MapLibre,
// sem chave. Só roda em build nativo (APK/dev build), não no Expo Go.
// A posição da pessoa só move o mapa: não é guardada nem logada.
import { Camera, Map, type CameraRef } from "@maplibre/maplibre-react-native";
import { useRef, useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { obterLocalizacaoPrecisa } from "@/data/localizacao";
import { radius, space } from "@/design/tokens";
import { useJambuTheme } from "@/design/theme";
import type { Ponto } from "@/features/review/new-restaurant-form";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Icon } from "@/ui/icon";
import { ESTILO_MAPA, pontoDoCentro, visaoInicial, ZOOM_RESTAURANTE } from "./map-view-state";

export type PickLocationModalProps = {
  visible: boolean;
  nome: string;
  inicial: Ponto | null;
  onConfirm: (ponto: Ponto) => void;
  onClose: () => void;
};

const PINO = 40;

export function PickLocationModal({ visible, onClose, ...props }: PickLocationModalProps) {
  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* Conteúdo separado: cada abertura começa do ponto inicial, sem o estado da vez anterior. */}
      {visible ? <PickLocationContent onClose={onClose} {...props} /> : null}
    </Modal>
  );
}

function PickLocationContent({ nome, inicial, onConfirm, onClose }: Omit<PickLocationModalProps, "visible">) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const [visao] = useState(() => visaoInicial(inicial));
  const centro = useRef<Ponto>(pontoDoCentro(visao.center));
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  async function usarMinhaLocalizacao() {
    setAviso(null);
    setBuscando(true);
    const resultado = await obterLocalizacaoPrecisa();
    setBuscando(false);
    if (resultado === "negada") return setAviso("Sem permissão de localização. Arraste o mapa até o restaurante.");
    if (resultado === "indisponivel") return setAviso("Não deu para achar sua localização. Arraste o mapa até o restaurante.");
    centro.current = resultado;
    camera.current?.flyTo({ center: [resultado.longitude, resultado.latitude], zoom: ZOOM_RESTAURANTE, duration: 800 });
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <View style={styles.fill}>
        <Map
          style={styles.fill}
          mapStyle={ESTILO_MAPA}
          attribution
          onRegionDidChange={(e) => {
            centro.current = pontoDoCentro(e.nativeEvent.center);
          }}
        >
          <Camera ref={camera} initialViewState={visao} />
        </Map>
        {/* Pino desenhado por cima: a ponta fica no centro do mapa. */}
        <View pointerEvents="none" style={styles.pinLayer}>
          <View style={styles.pin}>
            <Icon name="map-pin" size={PINO} color={colors.action} />
          </View>
        </View>
        <View style={[styles.top, { top: insets.top + space[12] }]}>
          <CloseButton onPress={onClose} />
          <View style={[styles.hint, { backgroundColor: colors.glass.android }]}>
            <AppText variant="reviewLabel">Arraste o mapa até o restaurante</AppText>
          </View>
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, paddingBottom: insets.bottom + space[16] }]}>
        <AppText variant="reviewRestaurant" numberOfLines={1}>
          {nome}
        </AppText>
        <AppText variant="reviewHint" tone="muted">
          Ponto escolhido no mapa
        </AppText>
        {aviso ? (
          <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite">
            {aviso}
          </AppText>
        ) : null}
        <Button
          label="Usar minha localização atual"
          variant="outline"
          loading={buscando}
          icon={<Icon name="location" size={18} color={colors.ink} />}
          onPress={usarMinhaLocalizacao}
          style={styles.action}
        />
        <Button label="Confirmar local" onPress={() => onConfirm(centro.current)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pinLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  // Sobe meio pino: a ponta de baixo do ícone marca o centro.
  pin: { transform: [{ translateY: -PINO / 2 }] },
  top: { position: "absolute", left: space[16], right: space[16], flexDirection: "row", alignItems: "center", gap: space[12] },
  hint: { flexShrink: 1, paddingHorizontal: space[12], paddingVertical: space[8], borderRadius: radius.full },
  panel: { paddingHorizontal: space[20], paddingTop: space[20], gap: space[8], borderTopLeftRadius: radius[24], borderTopRightRadius: radius[24], marginTop: -radius[24] },
  action: { marginTop: space[8] },
});
