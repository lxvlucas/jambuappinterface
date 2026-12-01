import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Gesture, GestureDetector, ScrollView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { easeOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import type { Dish, PhotoSize } from "@/domain/jambu";
import { Icon } from "@/ui/icon";
import { moveOf, orderForDrag, slotLeft } from "./reorder";
import { AddDishCard, addCardWidth, CardButton, ReviewDishCard } from "./review-dish-card";
import { dishCardHeight, dishCardWidth } from "./summary";

const gap = 12;
const margin = 20;
// Os outros cards abrem espaço em 180 ms (ease.out); o arrastado "cresce" com spring ao pegar.
const shift = { duration: 180, easing: easeOut };
const liftScale = 1.06;

type Drag = {
  order: SharedValue<string[]>;
  widths: SharedValue<Record<string, number>>;
  active: SharedValue<string | null>;
  lifted: SharedValue<string | null>;
  startLeft: SharedValue<number>;
  dragX: SharedValue<number>;
  lift: SharedValue<number>;
  ready: SharedValue<boolean>;
};

function DraggableCard({ dish, width, index, count, isChoice, drag, onEdit, onPhotoSize, onStart, onTick, onEnd, onStep }: {
  dish: Dish;
  width: number;
  index: number;
  count: number;
  isChoice: boolean;
  drag: Drag;
  onEdit: () => void;
  onPhotoSize: (size: PhotoSize) => void;
  onStart: () => void;
  onTick: () => void;
  onEnd: (from: number, to: number) => void;
  onStep: (delta: number) => void;
}) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  const id = dish.id;
  const before = useSharedValue<string[]>([]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        // Segurar a alça para pegar o prato; arrastar sem segurar continua rolando a fileira.
        .activateAfterLongPress(180)
        .onStart(() => {
          before.set(drag.order.get());
          drag.startLeft.set(slotLeft(drag.order.get(), id, drag.widths.get(), gap));
          drag.dragX.set(0);
          drag.active.set(id);
          drag.lifted.set(id);
          drag.lift.set(reduced ? 1 : withSpring(liftScale, { duration: 250, dampingRatio: 0.8 }));
          scheduleOnRN(onStart);
        })
        .onUpdate((event) => {
          drag.dragX.set(event.translationX);
          const center = drag.startLeft.get() + event.translationX + (drag.widths.get()[id] ?? 0) / 2;
          const next = orderForDrag(drag.order.get(), id, center, drag.widths.get(), gap);
          if (next !== drag.order.get()) {
            drag.order.set([...next]);
            scheduleOnRN(onTick);
          }
        })
        .onFinalize(() => {
          if (drag.active.get() !== id) return;
          // Solta: o card desliza do dedo até a vaga (o estilo troca para withTiming) e volta ao tamanho.
          drag.active.set(null);
          drag.lift.set(
            withTiming(1, { duration: 160 }, () => {
              drag.lifted.set(null);
            }),
          );
          const move = moveOf(before.get(), drag.order.get(), id);
          scheduleOnRN(onEnd, move?.from ?? -1, move?.to ?? -1);
        }),
    [before, drag, id, onEnd, onStart, onTick, reduced],
  );

  const style = useAnimatedStyle(() => {
    const isActive = drag.active.get() === id;
    const left = slotLeft(drag.order.get(), id, drag.widths.get(), gap);
    const x = isActive
      ? drag.startLeft.get() + drag.dragX.get()
      : drag.ready.get() && !reduced
        ? withTiming(left, shift)
        : left;
    return {
      zIndex: drag.lifted.get() === id ? 2 : 1,
      transform: [{ translateX: x }, { scale: drag.lifted.get() === id ? drag.lift.get() : 1 }],
    };
  });

  return (
    <Animated.View style={[styles.slot, style]}>
      <ReviewDishCard
        dish={dish}
        width={width}
        isChoice={isChoice}
        onEdit={onEdit}
        onPhotoSize={onPhotoSize}
        handle={
          count > 1 ? (
            <GestureDetector gesture={pan}>
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={`Mover ${dish.name}`}
                accessibilityHint="Segure e arraste para mudar a ordem dos pratos"
                accessibilityValue={{ text: `posição ${index + 1} de ${count}` }}
                accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
                onAccessibilityAction={(event) => onStep(event.nativeEvent.actionName === "increment" ? 1 : -1)}
              >
                <CardButton>
                  <Icon name="drag-handle" size={23.392} color={colors.ink} />
                </CardButton>
              </View>
            </GestureDetector>
          ) : null
        }
      />
    </Animated.View>
  );
}

type Props = {
  dishes: readonly Dish[];
  choiceDishId: string | null;
  onEdit: (id: string) => void;
  onMove: (from: number, to: number) => void;
  /** Slot "Adicionar prato" no fim (some quando já há 10 pratos). */
  onAdd?: () => void;
};

/**
 * Pratos de "Sua avaliação" (Figma "Pratos / rolagem horizontal"): cards lado a lado que rolam e
 * se reordenam pela alça — segura, o card cresce, arrasta até a vaga e solta. As posições vêm da
 * ordem num shared value (UI thread); o rascunho só muda ao soltar, então nada "pula" no fim.
 */
export function DishRow({ dishes, choiceDishId, onEdit, onMove, onAdd }: Props) {
  const [sizes, setSizes] = useState<Record<string, PhotoSize>>({});
  const [dragging, setDragging] = useState(false);

  const widths: Record<string, number> = {};
  for (const dish of dishes) {
    const size = dish.photo ?? sizes[dish.id];
    widths[dish.id] = dishCardWidth(size?.width ?? null, size?.height ?? null);
  }
  const ids = dishes.map((dish) => dish.id);
  const total = ids.reduce((sum, id) => sum + widths[id]!, 0) + gap * Math.max(0, ids.length - 1);

  const drag: Drag = {
    order: useSharedValue(ids),
    widths: useSharedValue(widths),
    active: useSharedValue<string | null>(null),
    lifted: useSharedValue<string | null>(null),
    startLeft: useSharedValue(0),
    dragX: useSharedValue(0),
    lift: useSharedValue(1),
    ready: useSharedValue(false),
  };

  // Rascunho → UI thread: ordem e larguras (fotos que carregaram, prato adicionado ou removido).
  const idsKey = ids.join("|");
  const widthsKey = ids.map((id) => widths[id]).join("|");
  useEffect(() => {
    drag.order.set(idsKey ? idsKey.split("|") : []);
    drag.widths.set(Object.fromEntries(idsKey.split("|").map((id, i) => [id, Number(widthsKey.split("|")[i])])));
    drag.ready.set(true);
    // drag.* são shared values estáveis; as chaves cobrem o que muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey, widthsKey]);

  const start = () => {
    setDragging(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };
  const tick = () => void Haptics.selectionAsync();
  const end = (from: number, to: number) => {
    setDragging(false);
    if (from >= 0 && to >= 0) onMove(from, to);
  };

  return (
    <ScrollView
      horizontal
      scrollEnabled={!dragging}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      style={styles.scroll}
    >
      <View style={{ width: total + (onAdd ? gap + addCardWidth : 0), height: dishCardHeight }}>
        {dishes.map((dish, index) => (
          <DraggableCard
            key={dish.id}
            dish={dish}
            width={widths[dish.id]!}
            index={index}
            count={dishes.length}
            isChoice={dish.id === choiceDishId}
            drag={drag}
            onEdit={() => onEdit(dish.id)}
            onPhotoSize={(size) => {
              if (!dish.photo && !sizes[dish.id]) setSizes((current) => ({ ...current, [dish.id]: size }));
            }}
            onStart={start}
            onTick={tick}
            onEnd={end}
            onStep={(delta) => {
              const to = index + delta;
              if (to >= 0 && to < dishes.length) onMove(index, to);
            }}
          />
        ))}
        {onAdd ? (
          <View style={[styles.slot, { left: total + gap }]}>
            <AddDishCard onPress={onAdd} />
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: margin },
  slot: { position: "absolute", top: 0, left: 0 },
});
