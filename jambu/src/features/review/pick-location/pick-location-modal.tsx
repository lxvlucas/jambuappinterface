// "Onde fica?" (Figma, seção 08, frames C e C2): a pessoa digita o endereço para chegar na área e arrasta o mapa
// para ajustar; o pino fica fixo no centro e "Confirmar local" envia o centro. Google Maps (react-native-maps); a chave entra no
// build pelo app.config.ts. O mapa só aparece em build nativo com a chave (APK do EAS).
// A posição da pessoa só move o mapa: não é guardada nem logada.
import { useRef, useState } from "react";
import { Keyboard, Modal, Pressable, StyleSheet, View } from "react-native";
import MapView, { PROVIDER_GOOGLE } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { obterLocalizacaoPrecisa } from "@/data/localizacao";
import { minTarget, radius, space } from "@/design/tokens";
import { useJambuTheme } from "@/design/theme";
import type { Ponto } from "@/features/review/new-restaurant-form";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { ReviewHeader } from "../review-header";
import { AddressSearch } from "./address-search";
import { DELTA_RESTAURANTE, podeConfirmar, pontoDaRegiao, regiaoInicial } from "./map-view-state";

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
  const mapa = useRef<MapView>(null);
  const [regiao] = useState(() => regiaoInicial(inicial));
  const centro = useRef<Ponto>(pontoDaRegiao(regiao));
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  // Sem ponto inicial, "Confirmar local" espera a pessoa mover o mapa (ou usar o GPS): o centro de São Luís
  // não é um lugar escolhido.
  const [moveu, setMoveu] = useState(false);
  // A pessoa arrastou enquanto o GPS respondia: vale o arraste, não a posição que chegou depois.
  const arrastouDuranteGps = useRef(false);

  async function usarMinhaLocalizacao() {
    setAviso(null);
    setBuscando(true);
    arrastouDuranteGps.current = false;
    const resultado = await obterLocalizacaoPrecisa();
    setBuscando(false);
    if (arrastouDuranteGps.current) return;
    if (resultado === "negada") return setAviso("Sem permissão de localização. Arraste o mapa até o restaurante.");
    if (resultado === "indisponivel") return setAviso("Não deu para achar sua localização. Arraste o mapa até o restaurante.");
    irPara(resultado);
  }

  // Sugestão escolhida ou GPS: a câmera voa até lá e conta como "moveu"; o centro é atualizado de novo quando o
  // mapa para (onRegionChangeComplete), e a pessoa ainda pode arrastar para ajustar.
  function irPara(ponto: Ponto) {
    centro.current = ponto;
    setMoveu(true);
    mapa.current?.animateToRegion({ ...ponto, latitudeDelta: DELTA_RESTAURANTE, longitudeDelta: DELTA_RESTAURANTE }, 800);
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ReviewHeader title={nome ? `Onde fica o ${nome}?` : "Onde fica o restaurante?"} titleVariant="reviewStep" closeLabel="Fechar o mapa" onClose={onClose} />
      <View style={styles.fill}>
        <MapView
          ref={mapa}
          style={styles.fill}
          provider={PROVIDER_GOOGLE}
          initialRegion={regiao}
          toolbarEnabled={false}
          onPress={Keyboard.dismiss}
          rotateEnabled={false}
          pitchEnabled={false}
          onRegionChangeComplete={(nova, detalhes) => {
            centro.current = pontoDaRegiao(nova);
            if (detalhes.isGesture) {
              arrastouDuranteGps.current = true;
              setMoveu(true);
            }
          }}
        />
        {/* Pino desenhado por cima: a ponta fica no centro do mapa. */}
        <View pointerEvents="none" style={styles.pinLayer}>
          <View style={styles.pin}>
            <Icon name="map-pin" size={PINO} color={colors.action} />
          </View>
        </View>
        <View pointerEvents="none" style={[styles.hint, { backgroundColor: colors.glass.android }]}>
          <AppText variant="reviewTiny">Arraste o mapa para ajustar o ponto</AppText>
        </View>
        <AddressSearch onLocate={irPara} />
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, paddingBottom: insets.bottom + space[8] }]}>
        <AppText variant="reviewHeader" numberOfLines={1}>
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
          label="Confirmar local"
          disabled={!podeConfirmar(inicial, moveu)}
          onPress={() => onConfirm(centro.current)}
          style={styles.confirm}
        />
        <Pressable
          onPress={usarMinhaLocalizacao}
          disabled={buscando}
          accessibilityRole="button"
          accessibilityState={{ busy: buscando }}
          style={styles.link}
        >
          <AppText variant="reviewAction" tone="action">
            {buscando ? "Buscando sua localização…" : "Usar minha localização atual"}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pinLayer: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  // Sobe meio pino: a ponta de baixo do ícone marca o centro.
  pin: { transform: [{ translateY: -PINO / 2 }] },
  // Perto do painel (Figma C): o topo fica para a busca de endereço.
  hint: { position: "absolute", bottom: radius[24] + space[12], alignSelf: "center", paddingHorizontal: space[12], paddingVertical: space[6], borderRadius: radius.full },
  panel: { paddingHorizontal: space[20], paddingTop: space[20], gap: space[4], borderTopLeftRadius: radius[24], borderTopRightRadius: radius[24], marginTop: -radius[24] },
  confirm: { marginTop: space[12] },
  link: { minHeight: minTarget, alignItems: "center", justifyContent: "center" },
});
