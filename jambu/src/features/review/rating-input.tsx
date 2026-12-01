import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo } from "react";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { formatRating } from "@/domain/jambu";
import { Stars } from "@/ui/stars";
import { starRating, tapRating } from "./rating-position";

// Figma "Sua nota / estrelas": estrelas de 58,3 a cada 43,3 — mas lá a estrela não enche a caixa,
// e aqui o SVG enche. A pedido do Lucas: estrelas ~10% menores que as do Figma e com folga entre
// elas. O toque usa exatamente esta geometria (starRating). No iPhone o mesmo tamanho em pt
// parecia menor que no S24 (a pedido do Lucas, 30/11): lá vai um pouco maior.
const starSize = Platform.OS === "ios" ? 41 : 37;
const starGap = 6;
const starStep = starSize + starGap;
const controlWidth = starStep * 4 + starSize;

type Props = { value: number; onChange: (rating: number) => void };

/**
 * Nota do prato: tocar escolhe a estrela inteira e, tocando de novo na mesma, desce de meia em meia
 * (4 → 3,5 → 3, tapRating); arrastar anda de meia em meia (starRating, pela posição real).
 * O dedo é lido na UI thread; só quando a nota muda o valor vai para o React (e vibra um "tique").
 * Leitor de tela: controle ajustável, deslizar para cima/baixo soma/tira meia estrela.
 */
export function RatingInput({ value, onChange }: Props) {
  const last = useSharedValue(value);
  useEffect(() => {
    last.set(value);
  }, [last, value]);

  const change = useCallback(
    (rating: number) => {
      Haptics.selectionAsync();
      onChange(rating);
    },
    [onChange],
  );

  const gesture = useMemo(() => {
    const emit = (rating: number) => {
      "worklet";
      if (rating === last.get()) return;
      last.set(rating);
      scheduleOnRN(change, rating);
    };
    const tap = Gesture.Tap().onEnd((event, success) => {
      if (!success) return;
      const star = starRating(event.x, starSize, starStep, "tap");
      emit(tapRating(last.get(), star));
    });
    // Horizontal ativa; vertical falha e deixa a tela rolar.
    const pan = Gesture.Pan()
      .activeOffsetX([-6, 6])
      .failOffsetY([-10, 10])
      .onUpdate((event) => emit(starRating(event.x, starSize, starStep, "drag")));
    return Gesture.Race(pan, tap);
  }, [last, change]);

  const step = (delta: number) => {
    const next = Math.min(5, Math.max(0.5, (value || 0) + delta));
    if (next !== value) change(next);
  };

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Nota do prato"
        accessibilityValue={{ text: value ? `${formatRating(value)} de 5` : "sem nota" }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => step(event.nativeEvent.actionName === "increment" ? 0.5 : -0.5)}
        style={{ width: controlWidth, height: starSize }}
      >
        <Stars rating={value} size={starSize} gap={starGap} />
      </View>
    </GestureDetector>
  );
}
