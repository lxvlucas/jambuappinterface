import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { ImageManipulator, SaveFormat, type ImageRef } from "expo-image-manipulator";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DarkSurface, useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { HeaderAction } from "../review-header";
import { finalCrop, fitRect, moveCrop, presetRect, resizeCrop, withinPostRange, type Corner, type Rect } from "./crop-geometry";

export type EditedPhoto = { uri: string; width: number; height: number };

// Proporções prontas pedidas pelo Lucas (largura ÷ altura); "Livre" é corte à mão.
const presets: { label: string; aspect: number | null }[] = [
  { label: "Livre", aspect: null },
  { label: "1:1", aspect: 1 },
  { label: "3:4", aspect: 3 / 4 },
  { label: "9:16", aspect: 9 / 16 },
];
// Decodifica no máximo 2400 px de lado: foto de câmera moderna não precisa ser carregada inteira.
const loadOptions = { maxWidth: 2400, maxHeight: 2400 };
const handleTarget = 44;
const handleArm = 22;
const handleThickness = 3;
const stagePadding = 24;

type Geometry = {
  rect: SharedValue<Rect>;
  fit: SharedValue<Rect & { scale: number }>;
  size: SharedValue<{ width: number; height: number }>;
  aspect: SharedValue<number | null>;
  start: SharedValue<Rect>;
};

// O "L" nasce no ponto do canto (centro do alvo) e abraça o retângulo por fora da borda de 1,5.
const armOffset = handleTarget / 2 - 1.5;
const cornerStyle: Record<Corner, object> = {
  topLeft: { borderTopWidth: handleThickness, borderLeftWidth: handleThickness, left: armOffset, top: armOffset },
  topRight: { borderTopWidth: handleThickness, borderRightWidth: handleThickness, right: armOffset, top: armOffset },
  bottomLeft: { borderBottomWidth: handleThickness, borderLeftWidth: handleThickness, left: armOffset, bottom: armOffset },
  bottomRight: { borderBottomWidth: handleThickness, borderRightWidth: handleThickness, right: armOffset, bottom: armOffset },
};

/** Canto arrastável: alvo de 44, desenho em "L" de 22 (como no Fotos do iOS). */
function CornerHandle({ corner, geometry }: { corner: Corner; geometry: Geometry }) {
  const { colors } = useJambuTheme();
  const { rect, fit, size, aspect, start } = geometry;
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .onStart(() => start.set(rect.get()))
        .onUpdate((event) => {
          const scale = fit.get().scale;
          const { width, height } = size.get();
          const min = Math.min(width, height) * 0.1;
          rect.set(resizeCrop(start.get(), corner, event.translationX / scale, event.translationY / scale, aspect.get(), width, height, min));
        }),
    [aspect, corner, fit, rect, size, start],
  );
  const style = useAnimatedStyle(() => {
    const f = fit.get();
    const r = rect.get();
    const right = corner === "topRight" || corner === "bottomRight";
    const bottom = corner === "bottomLeft" || corner === "bottomRight";
    return {
      left: f.x + (r.x + (right ? r.width : 0)) * f.scale - handleTarget / 2,
      top: f.y + (r.y + (bottom ? r.height : 0)) * f.scale - handleTarget / 2,
    };
  });
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.handle, style]}>
        <View style={[styles.arm, cornerStyle[corner], { borderColor: colors.ink }]} />
      </Animated.View>
    </GestureDetector>
  );
}

/** Escurecido do que fica de fora do corte: uma faixa por lado, dentro da área da foto. */
function Shade({ side, geometry }: { side: "top" | "bottom" | "left" | "right"; geometry: Geometry }) {
  const { rect, fit } = geometry;
  const style = useAnimatedStyle(() => {
    const f = fit.get();
    const r = rect.get();
    const left = f.x + r.x * f.scale;
    const top = f.y + r.y * f.scale;
    const width = r.width * f.scale;
    const height = r.height * f.scale;
    if (side === "top") return { left: f.x, top: f.y, width: f.width, height: top - f.y };
    if (side === "bottom") return { left: f.x, top: top + height, width: f.width, height: f.y + f.height - top - height };
    if (side === "left") return { left: f.x, top, width: left - f.x, height };
    return { left: left + width, top, width: f.x + f.width - left - width, height };
  });
  return <Animated.View pointerEvents="none" style={[styles.shade, style]} />;
}

/**
 * Máscara redonda (foto de perfil): escurece os cantos de fora do círculo inscrito no quadrado e desenha a borda dele.
 * Um anel com borda bem grossa, cortado pelo quadrado (overflow hidden), deixa só o círculo aberto.
 */
function CircleMask({ geometry }: { geometry: Geometry }) {
  const { colors } = useJambuTheme();
  const { rect, fit } = geometry;
  const ring = useAnimatedStyle(() => {
    const side = rect.get().width * fit.get().scale;
    return { left: -side, top: -side, width: side * 3, height: side * 3, borderRadius: side * 1.5, borderWidth: side };
  });
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
      <View pointerEvents="none" style={[styles.circle, { borderColor: colors.ink }]} />
    </>
  );
}

/** Retângulo de corte: borda e grade de terços (ou o círculo, na foto de perfil). Arrastar move. */
function CropFrame({ geometry, circle }: { geometry: Geometry; circle: boolean }) {
  const { colors } = useJambuTheme();
  const { rect, fit, size, start } = geometry;
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => start.set(rect.get()))
        .onUpdate((event) => {
          const scale = fit.get().scale;
          const { width, height } = size.get();
          rect.set(moveCrop(start.get(), event.translationX / scale, event.translationY / scale, width, height));
        }),
    [fit, rect, size, start],
  );
  const box = useAnimatedStyle(() => {
    const f = fit.get();
    const r = rect.get();
    return { left: f.x + r.x * f.scale, top: f.y + r.y * f.scale, width: r.width * f.scale, height: r.height * f.scale };
  });
  return (
    <>
      {(["top", "bottom", "left", "right"] as const).map((side) => (
        <Shade key={side} side={side} geometry={geometry} />
      ))}
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.box, circle ? styles.boxCircle : { borderColor: colors.ink }, box]}>
          {circle ? <CircleMask geometry={geometry} /> : null}
          {/* Grade de terços. */}
          <View pointerEvents="none" style={[styles.lineV, { left: "33.333%", backgroundColor: colors.ink }]} />
          <View pointerEvents="none" style={[styles.lineV, { left: "66.666%", backgroundColor: colors.ink }]} />
          <View pointerEvents="none" style={[styles.lineH, { top: "33.333%", backgroundColor: colors.ink }]} />
          <View pointerEvents="none" style={[styles.lineH, { top: "66.666%", backgroundColor: colors.ink }]} />
        </Animated.View>
      </GestureDetector>
    </>
  );
}

type Props = {
  /** Foto original (arquivo local do seletor ou da câmera). null = fechado. */
  uri: string | null;
  onCancel: () => void;
  onDone: (photo: EditedPhoto) => void;
  /** Proporção fixa (largura ÷ altura), sem os botões de proporção. Ex.: 1 na foto de perfil. */
  lockedAspect?: number;
  /** "circle": mostra o corte como círculo (foto de perfil, que aparece redonda). Use com lockedAspect 1. */
  mask?: "circle";
};

/**
 * Cortar e girar a foto do prato (sem quadro no Figma; segue o Fotos do iOS): grade de terços,
 * cantos para corte livre, proporções prontas (1:1, 3:4, 9:16) e girar 90°. O corte e o giro só
 * viram arquivo ao concluir; recortar de novo parte da foto original.
 */
export function CropEditor({ uri, onCancel, onDone, lockedAspect, mask }: Props) {
  return (
    <Modal visible={uri !== null} animationType="fade" presentationStyle="fullScreen" onRequestClose={onCancel}>
      <GestureHandlerRootView style={styles.fill}>
        <DarkSurface>{uri ? <CropContent uri={uri} onCancel={onCancel} onDone={onDone} lockedAspect={lockedAspect} mask={mask} /> : null}</DarkSurface>
      </GestureHandlerRootView>
    </Modal>
  );
}

function CropContent({ uri, onCancel, onDone, lockedAspect, mask }: Omit<Props, "uri"> & { uri: string }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const [image, setImage] = useState<ImageRef | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aspect, setAspect] = useState<number | null>(lockedAspect ?? null);
  /** Corte fora do que a API aceita (9:16 a 16:9): avisa aqui em vez de a publicação falhar depois. */
  const [outOfRange, setOutOfRange] = useState(false);
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const geometry: Geometry = {
    rect: useSharedValue<Rect>({ x: 0, y: 0, width: 1, height: 1 }),
    fit: useSharedValue({ x: 0, y: 0, width: 0, height: 0, scale: 1 }),
    size: useSharedValue({ width: 1, height: 1 }),
    aspect: useSharedValue<number | null>(lockedAspect ?? null),
    start: useSharedValue<Rect>({ x: 0, y: 0, width: 1, height: 1 }),
  };

  // Carrega a foto uma vez; a partir daí trabalha com a imagem nativa. As fotos vêm do seletor do
  // sistema ou da câmera, sempre como arquivo local (o ImageManipulator não lê ph://).
  useEffect(() => {
    let alive = true;
    ImageManipulator.manipulate(uri, loadOptions)
      .renderAsync()
      .then((ref) => {
        if (alive) setImage(ref);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [uri]);

  // Foto nova (abriu ou girou) ou proporção nova: retângulo volta ao maior possível centralizado.
  const imageWidth = image?.width ?? 0;
  const imageHeight = image?.height ?? 0;
  useEffect(() => {
    if (!imageWidth || !imageHeight) return;
    geometry.size.set({ width: imageWidth, height: imageHeight });
    geometry.rect.set(presetRect(aspect, imageWidth, imageHeight));
    geometry.aspect.set(aspect);
    // geometry.* são shared values estáveis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageWidth, imageHeight, aspect]);

  const fit =
    imageWidth && stage.width
      ? fitRect(imageWidth, imageHeight, stage.width - stagePadding * 2, stage.height - stagePadding * 2)
      : null;
  useEffect(() => {
    if (fit) geometry.fit.set({ ...fit, x: fit.x + stagePadding, y: fit.y + stagePadding });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fit?.x, fit?.y, fit?.scale]);

  const rotate = async () => {
    if (!image || busy) return;
    setBusy(true);
    try {
      setImage(await ImageManipulator.manipulate(image).rotate(90).renderAsync());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const done = async () => {
    if (!image || busy) return;
    // 1:1 e 3:4 saem na proporção exata e no tamanho que a API guarda (ela confere ao pixel); envio mais leve.
    const { crop, resize } = finalCrop(geometry.rect.get(), image.width, image.height, aspect);
    if (!withinPostRange(crop.width, crop.height)) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setOutOfRange(true);
      return;
    }
    setOutOfRange(false);
    setBusy(true);
    try {
      const context = ImageManipulator.manipulate(image).crop(crop);
      const result = await (await (resize ? context.resize(resize) : context).renderAsync()).saveAsync({
        compress: 0.9,
        format: SaveFormat.JPEG,
      });
      onDone({ uri: result.uri, width: result.width, height: result.height });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancelar corte" hitSlop={4}>
          <GlassSurface variant="frost" style={styles.round}>
            <Icon name="close-small" size={20} color={colors.ink} />
          </GlassSurface>
        </Pressable>
        <AppText variant="reviewHeader" accessibilityRole="header" style={styles.title}>
          Cortar
        </AppText>
        <HeaderAction label="Concluir" disabled={!image || busy} onPress={done} />
      </View>

      <View style={styles.fill} onLayout={(event) => setStage(event.nativeEvent.layout)}>
        {image && fit ? (
          <>
            <Image
              source={image}
              contentFit="fill"
              style={{ position: "absolute", left: fit.x + stagePadding, top: fit.y + stagePadding, width: fit.width, height: fit.height }}
              accessibilityLabel="Foto sendo cortada"
            />
            <CropFrame geometry={geometry} circle={mask === "circle"} />
            {(["topLeft", "topRight", "bottomLeft", "bottomRight"] as const).map((corner) => (
              <CornerHandle key={corner} corner={corner} geometry={geometry} />
            ))}
          </>
        ) : (
          <View style={styles.center}>
            {failed ? (
              <AppText variant="feedBody" tone="muted" style={styles.centerText}>
                Não foi possível abrir esta foto para cortar.
              </AppText>
            ) : (
              <ActivityIndicator color={colors.ink} />
            )}
          </View>
        )}
        {busy && image ? (
          <View style={[styles.center, StyleSheet.absoluteFill]} pointerEvents="none">
            <ActivityIndicator color={colors.ink} />
          </View>
        ) : null}
      </View>

      {outOfRange ? (
        <AppText variant="reviewItemMeta" tone="error" style={styles.warning} accessibilityLiveRegion="polite">
          O corte precisa ficar entre 9:16 (alto) e 16:9 (largo). Ajuste os cantos ou escolha uma proporção.
        </AppText>
      ) : null}
      <View style={[styles.tools, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.presets} accessibilityRole={lockedAspect === undefined ? "radiogroup" : undefined}>
          {(lockedAspect === undefined ? presets : []).map((preset) => {
            const selected = preset.aspect === aspect;
            return (
              <Pressable
                key={preset.label}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setAspect(preset.aspect);
                  setOutOfRange(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={preset.aspect === null ? "Corte livre" : `Proporção ${preset.label}`}
                style={[styles.chip, { backgroundColor: selected ? colors.ink : colors.raised }]}
              >
                <AppText variant="reviewAction" style={{ color: selected ? colors.background : colors.ink }}>
                  {preset.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <Pressable onPress={rotate} disabled={!image || busy} accessibilityRole="button" accessibilityLabel="Girar 90 graus" hitSlop={4}>
          <GlassSurface variant="frost" style={styles.round}>
            <Icon name="rotate" size={20} color={colors.ink} />
          </GlassSurface>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 20, paddingBottom: 8 },
  title: { flex: 1 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  centerText: { textAlign: "center", paddingHorizontal: 32 },
  shade: { position: "absolute", backgroundColor: "rgba(0,0,0,0.55)" },
  box: { position: "absolute", borderWidth: 1.5 },
  boxCircle: { borderWidth: 0, overflow: "hidden" },
  ring: { position: "absolute", borderColor: "rgba(0,0,0,0.55)" },
  circle: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, borderRadius: 9999, borderWidth: 1.5 },
  lineV: { position: "absolute", top: 0, bottom: 0, width: StyleSheet.hairlineWidth * 2, opacity: 0.45 },
  lineH: { position: "absolute", left: 0, right: 0, height: StyleSheet.hairlineWidth * 2, opacity: 0.45 },
  handle: { position: "absolute", width: handleTarget, height: handleTarget },
  arm: { position: "absolute", width: handleArm, height: handleArm },
  tools: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 12 },
  presets: { flex: 1, flexDirection: "row", gap: 8 },
  warning: { paddingHorizontal: 20, paddingTop: 8, textAlign: "center" },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
