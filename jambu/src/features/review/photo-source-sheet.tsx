import { useCameraPermissions } from "expo-camera";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useEffect } from "react";
import { BackHandler, Linking, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useRestaurantPicker } from "@/data/review-queries";
import { easeDrawer } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { PressableScale } from "@/ui/pressable-scale";
import { singleFlight } from "./camera/single-flight";
import { pickSlots } from "./draft";
import { accessState } from "./media-access";
import { useReviewDraft } from "./review-draft-context";

type Props = {
  visible: boolean;
  /** X, toque no fundo, arrastar para baixo e o voltar do Android. */
  onClose: () => void;
  /** Depois de seguir para a câmera ou para o prato (quem abriu decide se o sheet some). */
  onLeave?: () => void;
  /** Aberto em "Sua avaliação" (adicionar prato): o último prato volta para lá, sem empilhar outra. */
  returnTo?: "summary";
};

// Fechar por arrasto: passou de 80 pt ou soltou num puxão rápido (um flick basta).
const dismissDistance = 80;
const dismissVelocity = 800;
const snapBack = { duration: 300, dampingRatio: 0.8 } as const;

// Uma janela do seletor do sistema por vez (dois toques rápidos não abrem duas).
const openSystemPicker = singleFlight((limit: number) =>
  launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    orderedSelection: true,
  }),
);

type OptionProps = {
  icon: "camera" | "image";
  title: string;
  meta: string;
  disabled?: boolean;
  onPress: () => void;
};

/** Linha de origem (Figma "Tirar foto" / "Escolher da galeria"): ícone, título, apoio e seta. */
function SourceOption({ icon, title, meta, disabled = false, onPress }: OptionProps) {
  const { colors } = useJambuTheme();
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${meta}`}
      accessibilityState={{ disabled }}
      style={[styles.option, { backgroundColor: colors.raised }, disabled && styles.dimmed]}
    >
      <View style={[styles.optionIcon, { backgroundColor: colors.surface }]}>
        <Icon name={icon} size={20} color={colors.ink} />
      </View>
      <View style={styles.optionText}>
        <AppText variant="reviewOrigin" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="reviewOriginMeta" tone="muted" numberOfLines={1}>
          {meta}
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

/**
 * Figma "Foto do prato · câmera ou galeria (sheet)": sobe por cima do passo atual e leva à câmera
 * do Jambu ou ao seletor de fotos do sistema (várias, na ordem escolhida).
 *
 * Fica dentro da própria tela, sem `Modal`: o seletor do sistema abre por cima dele no iOS (uma
 * Modal aberta atrapalha a apresentação) e nada troca de janela. Sempre montado; escondido, fica
 * fora da tela, sem toque e fora do leitor de tela.
 */
export function PhotoSourceSheet({ visible, onClose, onLeave, returnTo }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { draft, dispatch } = useReviewDraft();
  const restaurant = useRestaurantPicker().data?.catalog.find((place) => place.id === draft.restaurantId);
  const slots = pickSlots(draft);

  // Câmera bloqueada de vez (só pelos Ajustes): a linha avisa e abre os Ajustes. Nos outros casos
  // a tela da câmera pede a permissão.
  const [cameraPermission] = useCameraPermissions();
  const cameraBlocked = accessState(cameraPermission) === "blocked";

  // progress: 0 escondido → 1 aberto. drag: quanto o dedo puxou para baixo. height: medida real
  // da janela (antes da medida, a altura da tela garante que nasce fora dela).
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);
  const height = useSharedValue(screen);

  useEffect(() => {
    if (visible) drag.set(0);
    // Curva de gaveta do iOS (motion.md): abre em 420 ms, fecha mais rápido, em 280 ms. Fechar
    // depois de um arrasto continua do ponto onde o dedo soltou (drag fica, progress vai a 0).
    progress.set(
      withTiming(visible ? 1 : 0, {
        duration: visible ? motion.sheet : motion.sheetClose,
        easing: easeDrawer,
        // O movimento reduzido é tratado abaixo (só opacidade); a animação em si continua.
        reduceMotion: ReduceMotion.Never,
      }),
    );
  }, [visible, progress, drag]);

  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [visible, onClose]);

  const pan = Gesture.Pan()
    .enabled(visible)
    .onUpdate((event) => {
      // Para cima, resistência (a janela não descola do fundo); para baixo, segue o dedo.
      drag.set(event.translationY > 0 ? event.translationY : event.translationY / 6);
    })
    .onEnd((event) => {
      if (event.translationY > dismissDistance || event.velocityY > dismissVelocity) {
        scheduleOnRN(onClose);
      } else {
        drag.set(withSpring(0, { ...snapBack, velocity: event.velocityY }));
      }
    });

  const scrimStyle = useAnimatedStyle(() => {
    const h = height.get();
    const pulled = h > 0 ? Math.min(1, Math.max(0, drag.get()) / h) : 0;
    return { opacity: progress.get() * (1 - pulled) };
  });
  const sheetStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.get(), transform: [{ translateY: Math.max(0, drag.get()) }] }
      : { transform: [{ translateY: (1 - progress.get()) * height.get() + drag.get() }] },
  );

  const advance = (photos: { uri: string; width: number | null; height: number | null }[]) => {
    dispatch({ type: "photos", photos });
    pushOnce({ pathname: "/review/dish", params: returnTo ? { returnTo } : {} });
    onLeave?.();
  };

  const pickFromGallery = async () => {
    const result = await openSystemPicker(slots);
    if (!result || result.canceled || result.assets.length === 0) return;
    advance(result.assets.map((asset) => ({ uri: asset.uri, width: asset.width, height: asset.height })));
  };

  const openCamera = () => {
    if (cameraBlocked) {
      void Linking.openSettings();
      return;
    }
    pushOnce({ pathname: "/review/camera", params: returnTo ? { returnTo } : {} });
    onLeave?.();
  };

  const full = slots === 0;

  return (
    <View
      pointerEvents={visible ? "box-none" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable style={styles.fill} onPress={onClose} accessibilityLabel="Fechar" accessibilityRole="button" />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal={visible}
        onLayout={(event) => height.set(event.nativeEvent.layout.height)}
        style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 28 }, sheetStyle]}
      >
        <GestureDetector gesture={pan}>
          <View>
            <View style={styles.grabberArea}>
              <View style={[styles.grabber, { backgroundColor: colors.muted }]} />
            </View>
            <View style={styles.header}>
              <View style={styles.titles}>
                <AppText variant="postSection" accessibilityRole="header">
                  Foto do prato
                </AppText>
                <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
                  {restaurant?.name ?? " "}
                </AppText>
              </View>
              <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" hitSlop={4}>
                <Icon name="close" size={48} />
              </Pressable>
            </View>
          </View>
        </GestureDetector>

        <View style={styles.options}>
          <SourceOption
            icon="camera"
            title="Tirar foto"
            meta={cameraBlocked ? "Sem acesso à câmera · abrir Ajustes" : "Abre a câmera do Jambu"}
            disabled={full}
            onPress={openCamera}
          />
          <SourceOption
            icon="image"
            title="Escolher da galeria"
            meta="Fotos do celular · uma ou mais"
            disabled={full}
            onPress={pickFromGallery}
          />
        </View>

        <View style={styles.hint}>
          <Icon name="camera-small" size={20} color={colors.muted} />
          <AppText variant="reviewHint" tone="muted" style={styles.hintText}>
            {full
              ? "Esta avaliação já tem o máximo de pratos."
              : "Cada prato precisa de uma foto.\nVocê poderá escrever sobre ele na próxima etapa."}
          </AppText>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
  },
  // Mais alto e com mais respiro (pedido do Lucas, 30/11: o sheet estava baixo e apertado).
  grabberArea: { height: 28, alignItems: "center", paddingTop: 10 },
  grabber: { width: 36, height: 4, borderRadius: 2 },
  header: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 4 },
  titles: { flex: 1, gap: 2 },
  options: { gap: 12, marginTop: 12 },
  option: {
    minHeight: 80,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
  },
  optionIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  optionText: { flex: 1, gap: 2 },
  // Figma: origem indisponível a 45%.
  dimmed: { opacity: 0.45 },
  hint: { flexDirection: "row", gap: 8, paddingHorizontal: 4, paddingTop: 24 },
  hintText: { flex: 1 },
});
