import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DarkSurface, useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";
import { maxDishes, pickSlots } from "../draft";
import { accessState } from "../media-access";
import { useReviewDraft } from "../review-draft-context";
import { flashInfo, type Flash } from "./flash";
import { singleFlight } from "./single-flight";
import { shutterSize, viewfinder } from "./viewfinder";
import { useContentWidth } from "@/ui/shell-layout";

const buttonSize = 48;

// Dois toques no disparo = uma foto só: takePictureAsync demora e o segundo toque é ignorado.
// No módulo porque só existe uma câmera aberta por vez (a doc do expo-camera exige isso).
const takePicture = singleFlight(async (camera: ComponentRef<typeof CameraView> | null) => {
  const picture = await camera?.takePictureAsync({ quality: 0.9 });
  return picture ? { uri: picture.uri, width: picture.width, height: picture.height } : null;
});

/** Guias de terços sobre o visor (Figma: linhas de 1 px em cor/texto a 18%). */
function ThirdsGrid({ width, height }: { width: number; height: number }) {
  const { colors } = useJambuTheme();
  const line = { backgroundColor: colors.ink, opacity: 0.18 };
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {[1, 2].map((part) => (
        <View key={`h${part}`} style={[styles.lineH, line, { top: (height * part) / 3 }]} />
      ))}
      {[1, 2].map((part) => (
        <View key={`v${part}`} style={[styles.lineV, line, { left: (width * part) / 3 }]} />
      ))}
    </View>
  );
}

/**
 * Câmera própria (Figma "A · Câmera"): visor 3:4 com guias, fechar e flash em vidro, disparo de 72.
 * A foto vira um prato e a tela é trocada pela do prato (voltar de lá cai na galeria, não aqui).
 * Sempre escura, como o visor de qualquer câmera.
 */
export function CameraScreen() {
  return (
    <DarkSurface>
      <CameraContent />
    </DarkSurface>
  );
}

function CameraContent() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  // No PC a câmera abre na coluna central: a largura é a dela, não a da janela.
  const contentWidth = useContentWidth();
  const { draft, dispatch } = useReviewDraft();
  const { returnTo } = useLocalSearchParams<{ returnTo?: "summary" }>();
  const [permission, requestPermission] = useCameraPermissions();
  const access = accessState(permission);
  // Primeira vez: pede na hora (o texto do sistema explica o porquê).
  useEffect(() => {
    if (access === "undetermined") requestPermission();
  }, [access, requestPermission]);
  const cameraRef = useRef<ComponentRef<typeof CameraView>>(null);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState<Flash>("off");
  const [failed, setFailed] = useState(false);
  const frame = viewfinder({ width: contentWidth, height: screen.height, top: insets.top, bottom: insets.bottom });
  const full = pickSlots(draft) === 0;
  const flashState = flashInfo(flash);

  const capture = async () => {
    if (!ready || full) return;
    try {
      const photo = await takePicture(cameraRef.current);
      if (!photo) return;
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      dispatch({ type: "photos", photos: [photo] });
      // Vindo de "Sua avaliação", o prato volta para lá no fim (returnTo segue junto).
      router.replace({ pathname: "/review/dish", params: returnTo ? { returnTo } : {} });
    } catch {
      setFailed(true);
    }
  };

  const canShow = access === "granted";
  const noAccess = access === "denied" || access === "blocked";

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.visor, { top: frame.top, left: frame.left, width: frame.width, height: frame.height }]}>
        {canShow ? (
          <>
            <CameraView
              ref={cameraRef}
              style={StyleSheet.absoluteFill}
              facing="back"
              mode="picture"
              flash={flash}
              // Android: prévia no formato da foto (4:3 do sensor), sem cortar diferente do resultado.
              ratio="4:3"
              onCameraReady={() => setReady(true)}
              onMountError={() => setFailed(true)}
            />
            <ThirdsGrid width={frame.width} height={frame.height} />
          </>
        ) : noAccess || access === "undetermined" ? (
          <View style={[styles.message, { backgroundColor: colors.surface }]}>
            <View style={[styles.messageIcon, { backgroundColor: colors.raised }]}>
              <Icon name="camera-medium" size={24} color={colors.muted} />
            </View>
            <AppText variant="reviewItem" style={styles.center}>
              Sem acesso à câmera
            </AppText>
            <AppText variant="feedBody" tone="muted" style={styles.center}>
              {access === "blocked"
                ? "Para tirar a foto aqui, permita o acesso à câmera nos Ajustes. Você também pode escolher uma foto da galeria."
                : "Para tirar a foto aqui, permita o acesso à câmera. Você também pode escolher uma foto da galeria."}
            </AppText>
            <Pressable
              onPress={() => (access === "blocked" ? Linking.openSettings() : requestPermission())}
              accessibilityRole="button"
              style={[styles.messageButton, { borderColor: colors.outline }]}
            >
              <AppText variant="reviewStep">{access === "blocked" ? "Abrir Ajustes" : "Permitir acesso"}</AppText>
            </Pressable>
          </View>
        ) : null}
        {failed ? (
          <View style={[styles.failed, { backgroundColor: colors.scrim }]}>
            <AppText variant="feedBody" style={styles.center}>
              Não foi possível usar a câmera. Feche e tente de novo, ou escolha uma foto da galeria.
            </AppText>
          </View>
        ) : null}
      </View>

      <View style={[styles.controls, { top: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Fechar câmera" hitSlop={4}>
          <GlassSurface variant="frost" style={styles.round}>
            <Icon name="close-small" size={20} color={colors.ink} />
          </GlassSurface>
        </Pressable>
        {canShow ? (
          <Pressable
            onPress={() => setFlash(flashState.next)}
            accessibilityRole="button"
            accessibilityLabel={flashState.label}
            accessibilityHint="Toque para trocar o modo do flash"
            hitSlop={4}
          >
            <GlassSurface variant="frost" style={styles.round}>
              {/* Ligado: verde; automático: texto + "A"; desligado: apagado. */}
              <Icon name="flash" size={20} color={flash === "on" ? colors.action : flash === "auto" ? colors.ink : colors.muted} />
              {flash === "auto" ? (
                <AppText variant="reviewBadge" style={styles.auto}>
                  A
                </AppText>
              ) : null}
            </GlassSurface>
          </Pressable>
        ) : null}
      </View>

      {canShow ? (
        <View style={[styles.shutterRow, { top: frame.shutterTop }]}>
          <PressableScale
            onPress={capture}
            disabled={!ready || full}
            accessibilityRole="button"
            accessibilityLabel="Fotografar prato"
            accessibilityState={{ disabled: !ready || full }}
            style={{ opacity: ready && !full ? 1 : 0.4 }}
          >
            <Icon name="shutter" size={shutterSize} />
          </PressableScale>
          {full ? (
            <AppText variant="reviewItemMeta" tone="muted" style={styles.fullNote}>
              Você já tem {maxDishes} pratos nesta avaliação.
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  visor: { position: "absolute", overflow: "hidden" },
  lineH: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth * 2 },
  lineV: { position: "absolute", top: 0, bottom: 0, width: StyleSheet.hairlineWidth * 2 },
  controls: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  round: { width: buttonSize, height: buttonSize, borderRadius: buttonSize / 2, alignItems: "center", justifyContent: "center" },
  auto: { position: "absolute", right: 9, bottom: 7 },
  shutterRow: { position: "absolute", left: 0, right: 0, alignItems: "center", gap: 8 },
  fullNote: { textAlign: "center" },
  message: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, paddingHorizontal: 32 },
  messageIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  messageButton: { height: 52, paddingHorizontal: 24, borderRadius: 999, borderWidth: 1, alignItems: "center", justifyContent: "center", marginTop: 12 },
  center: { textAlign: "center" },
  failed: { position: "absolute", left: 0, right: 0, bottom: 0, padding: 16 },
});
