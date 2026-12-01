import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { pictures } from "@/data/fixtures/pictures";
import type { Dish } from "@/domain/jambu";
import { photoBounds } from "./photo-geometry";
import { rubberBand, settlePage, shouldDismiss } from "./viewer-gestures";

// Portado do protótipo (zoom-photo.tsx, commit d8f39c8), que já funcionava no aparelho.
// API de gestos legada do RNGH 3 (Gesture.*) mantida de propósito: é o código comprovado.

// motion.md: a foto assenta em ~360 ms, spring sem quique.
const snap = { duration: 360, dampingRatio: 1 } as const;
const zoomed = 1.05;
const minZoom = 1;
const maxZoom = 4;
// Toque duplo: assenta rápido e sem quique (Apple: response ~0,25–0,3).
const zoomSpring = { duration: 240, dampingRatio: 1 } as const;

type Size = { width: number; height: number };

function GalleryPage({ dish, page, index, scale, x, y, width, sizes }: {
  dish: Dish;
  page: number;
  index: SharedValue<number>;
  scale: SharedValue<number>;
  x: SharedValue<number>;
  y: SharedValue<number>;
  width: number;
  sizes: SharedValue<Record<number, Size>>;
}) {
  // Só a foto atual recebe zoom e arraste; as outras ficam paradas.
  const style = useAnimatedStyle(() => {
    const current = index.get() === page;
    return {
      transform: [
        { translateX: current ? x.get() : 0 },
        { translateY: current ? y.get() : 0 },
        { scale: current ? scale.get() : 1 },
      ],
    };
  });
  return (
    <Animated.View style={[{ width }, styles.page, style]}>
      <Image
        source={pictures[dish.imageUrl] ?? { uri: dish.imageUrl }}
        contentFit="contain"
        accessibilityLabel={`Foto de ${dish.name}. Toque duas vezes ou use dois dedos para ampliar.`}
        onLoad={(event) =>
          sizes.set({ ...sizes.get(), [page]: { width: event.source.width, height: event.source.height } })
        }
        style={styles.fill}
      />
    </Animated.View>
  );
}

type Props = {
  dishes: readonly Dish[];
  initialIndex: number;
  onIndexChange: (index: number) => void;
  onZoomChange: (zoomed: boolean) => void;
  onDismiss: () => void;
  /** Deslocamento vertical do arraste para fechar (o pai usa para clarear o fundo e o HUD). */
  dragY: SharedValue<number>;
  /** Toque único (sem ser o primeiro de um toque duplo): mostra/esconde o HUD. */
  onSingleTap: () => void;
};

/** Fotos lado a lado: arraste lateral troca de prato, para baixo fecha, pinça/toque duplo amplia. */
export function ZoomGallery({ dishes, initialIndex, onIndexChange, onZoomChange, onDismiss, dragY, onSingleTap }: Props) {
  const reduced = useReducedMotion();
  const [layout, setLayout] = useState<Size>({ width: 1, height: 1 });
  const width = useSharedValue(1);
  const height = useSharedValue(1);
  const index = useSharedValue(initialIndex);
  const offset = useSharedValue(0);
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const start = useSharedValue(0);
  const axis = useSharedValue(0); // 0 indefinido · 1 horizontal · 2 vertical
  const base = useSharedValue(1);
  const focalX = useSharedValue(0);
  const focalY = useSharedValue(0);
  const sizes = useSharedValue<Record<number, Size>>({});
  const count = dishes.length;

  useAnimatedReaction(
    () => scale.get() > zoomed,
    (isZoomed, previous) => {
      if (isZoomed !== previous) scheduleOnRN(onZoomChange, isZoomed);
    },
  );

  const gestures = useMemo(() => {
    const clamp = (value: number, bound: number) => {
      "worklet";
      return Math.max(-bound, Math.min(bound, value));
    };
    const bounds = (zoom: number) => {
      "worklet";
      const size = sizes.get()[index.get()];
      return photoBounds(width.get(), height.get(), size?.width ?? width.get(), size?.height ?? height.get(), zoom);
    };
    const pan = Gesture.Pan()
      .maxPointers(1)
      .minDistance(8)
      .onStart(() => {
        cancelAnimation(offset);
        cancelAnimation(dragY);
        // Pegar a foto ampliada em movimento a segura na hora (interrompível).
        cancelAnimation(x);
        cancelAnimation(y);
        start.set(offset.get());
        savedX.set(x.get());
        savedY.set(y.get());
        axis.set(0);
      })
      .onUpdate((event) => {
        if (scale.get() > zoomed) {
          x.set(clamp(savedX.get() + event.translationX, bounds(scale.get()).x));
          y.set(clamp(savedY.get() + event.translationY, bounds(scale.get()).y));
          return;
        }
        if (!axis.get() && Math.hypot(event.translationX, event.translationY) > 8) {
          axis.set(Math.abs(event.translationY) > Math.abs(event.translationX) * 1.15 ? 2 : 1);
        }
        if (axis.get() === 2) {
          dragY.set(event.translationY);
        } else if (axis.get() === 1) {
          // Resistência elástica nas pontas (primeira e última foto).
          const value = start.get() + event.translationX;
          const min = -(count - 1) * width.get();
          offset.set(value > 0 ? value * 0.22 : value < min ? min + (value - min) * 0.22 : value);
        }
      })
      .onEnd((event) => {
        if (scale.get() > zoomed) {
          offset.set(withSpring(-index.get() * width.get(), snap));
          // Momentum: a foto ampliada continua com a velocidade do dedo e desacelera, presa às bordas.
          const limit = bounds(scale.get());
          x.set(withDecay({ velocity: event.velocityX, clamp: [-limit.x, limit.x] }));
          y.set(withDecay({ velocity: event.velocityY, clamp: [-limit.y, limit.y] }));
          return;
        }
        if (axis.get() === 2) {
          offset.set(withSpring(-index.get() * width.get(), snap));
          if (shouldDismiss(event.translationY, event.velocityY, height.get())) {
            dragY.set(
              withTiming(height.get(), { duration: reduced ? 0 : 200 }, (done) => {
                if (done) scheduleOnRN(onDismiss);
              }),
            );
          } else {
            dragY.set(withSpring(0, { ...snap, velocity: event.velocityY }));
          }
          return;
        }
        const delta = offset.get() + index.get() * width.get();
        const next = settlePage(index.get(), delta, event.velocityX, width.get(), count);
        index.set(next);
        offset.set(withSpring(-next * width.get(), { ...snap, velocity: event.velocityX }));
        scheduleOnRN(onIndexChange, next);
      })
      .onFinalize((_event, success) => {
        if (!success) {
          offset.set(withSpring(-index.get() * width.get(), snap));
          dragY.set(withSpring(0, snap));
        }
      });
    const pinch = Gesture.Pinch()
      .onStart((event) => {
        cancelAnimation(scale);
        cancelAnimation(x);
        cancelAnimation(y);
        base.set(scale.get());
        savedX.set(x.get());
        savedY.set(y.get());
        focalX.set(event.focalX - width.get() / 2);
        focalY.set(event.focalY - height.get() / 2);
      })
      .onUpdate((event) => {
        // Borda macia além de 1× e 4× (volta com spring ao soltar).
        const next = rubberBand(base.get() * event.scale, minZoom, maxZoom);
        scale.set(next);
        // O ponto entre os dedos fica sob os dedos e acompanha se eles andarem juntos.
        const limit = bounds(Math.max(minZoom, next));
        const fx = event.focalX - width.get() / 2;
        const fy = event.focalY - height.get() / 2;
        x.set(clamp(focalX.get() - ((focalX.get() - savedX.get()) * next) / base.get() + (fx - focalX.get()), limit.x));
        y.set(clamp(focalY.get() - ((focalY.get() - savedY.get()) * next) / base.get() + (fy - focalY.get()), limit.y));
      })
      .onEnd(() => {
        // Soltou além dos limites: volta ao limite; em 1×, recentra.
        if (scale.get() <= minZoom + 0.01) {
          scale.set(withSpring(minZoom, zoomSpring));
          x.set(withSpring(0, zoomSpring));
          y.set(withSpring(0, zoomSpring));
          return;
        }
        const target = Math.min(maxZoom, scale.get());
        const limit = bounds(target);
        scale.set(withSpring(target, zoomSpring));
        x.set(withSpring(clamp(x.get(), limit.x), zoomSpring));
        y.set(withSpring(clamp(y.get(), limit.y), zoomSpring));
      });
    const doubleTap = Gesture.Tap()
      .numberOfTaps(2)
      .maxDistance(8)
      .maxDuration(220)
      .maxDelay(250)
      .onEnd((event, success) => {
        if (!success) return;
        const zoom = zoomSpring;
        // Já ampliada: volta a 1, centralizada.
        if (scale.get() > zoomed) {
          scale.set(withSpring(1, zoom));
          x.set(withSpring(0, zoom));
          y.set(withSpring(0, zoom));
          return;
        }
        // Amplia no ponto tocado: com escala s em torno do centro, o ponto a f do centro vai a f·s;
        // deslocar −f·(s−1) o mantém sob o dedo. photoBounds impede mostrar fundo fora da foto.
        const target = 2.5;
        const limit = bounds(target);
        const fx = event.x - width.get() / 2;
        const fy = event.y - height.get() / 2;
        scale.set(withSpring(target, zoom));
        x.set(withSpring(clamp(-fx * (target - 1), limit.x), zoom));
        y.set(withSpring(clamp(-fy * (target - 1), limit.y), zoom));
      });
    // Toque único espera o duplo falhar (Exclusive): um toque esconde o HUD, dois ampliam.
    const singleTap = Gesture.Tap()
      .maxDistance(8)
      .onEnd((_event, success) => {
        if (success) scheduleOnRN(onSingleTap);
      });
    return Gesture.Simultaneous(pinch, Gesture.Race(pan, Gesture.Exclusive(doubleTap, singleTap)));
  }, [axis, base, count, dragY, focalX, focalY, height, index, offset, onDismiss, onIndexChange, onSingleTap, reduced, savedX, savedY, scale, sizes, start, width, x, y]);

  const strip = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));
  // Ao arrastar para baixo, a foto acompanha o dedo e encolhe um pouco (até 12%).
  const stage = useAnimatedStyle(() => ({
    transform: [
      { translateY: dragY.get() },
      { scale: 1 - Math.min(Math.abs(dragY.get()) / height.get(), 1) * 0.12 },
    ],
  }));

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event) => {
        const next = event.nativeEvent.layout;
        setLayout({ width: next.width, height: next.height });
        width.set(next.width);
        height.set(next.height);
        offset.set(-index.get() * next.width);
      }}
    >
      <GestureDetector gesture={gestures}>
        <Animated.View style={[styles.stage, stage]}>
          <Animated.View style={[styles.strip, { width: layout.width * count }, strip]}>
            {dishes.map((dish, page) => (
              <GalleryPage
                key={dish.id}
                dish={dish}
                page={page}
                index={index}
                scale={scale}
                x={x}
                y={y}
                width={layout.width}
                sizes={sizes}
              />
            ))}
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { width: "100%", height: "100%" },
  stage: { flex: 1, overflow: "hidden" },
  strip: { height: "100%", flexDirection: "row" },
  page: { height: "100%" },
});
