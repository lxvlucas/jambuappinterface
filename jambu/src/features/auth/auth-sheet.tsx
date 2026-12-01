import { useEffect, type ReactNode } from "react";
import { BackHandler, Keyboard, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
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
import { easeDrawer } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";

type Props = { visible: boolean; onClose: () => void; children: ReactNode };

// Figma "Login · 02" › Animações: o sheet sobe em 500 ms na curva de gaveta e o fundo escurece em
// 350 ms (ease.out). Fecha mais rápido, como os outros sheets (motion.md: 280 ms).
const openMs = 500;
const closeMs = 280;
const dismissDistance = 80;
const dismissVelocity = 800;
const snapBack = { duration: 300, dampingRatio: 0.8 } as const;
const dismissKeyboard = () => Keyboard.dismiss();

/**
 * Sheet dos formulários de login: por cima das boas-vindas, sem Modal (o teclado e o leitor de
 * tela ficam na mesma janela). Arrastar a alça ou o cabeçalho para baixo fecha; com o teclado
 * aberto, o sheet sobe junto e o conteúdo rola se não couber.
 */
export function AuthSheet({ visible, onClose, children }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (visible) drag.set(0);
    progress.set(
      withTiming(visible ? 1 : 0, {
        duration: visible ? openMs : closeMs,
        easing: easeDrawer,
        reduceMotion: ReduceMotion.Never, // o movimento reduzido vira só opacidade, abaixo
      }),
    );
    if (!visible) Keyboard.dismiss();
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
    .onStart(() => {
      scheduleOnRN(dismissKeyboard);
    })
    .onUpdate((event) => {
      drag.set(event.translationY > 0 ? event.translationY : event.translationY / 6);
    })
    .onEnd((event) => {
      if (event.translationY > dismissDistance || event.velocityY > dismissVelocity) {
        scheduleOnRN(onClose);
      } else {
        drag.set(withSpring(0, { ...snapBack, velocity: event.velocityY }));
      }
    });

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get() * 1.4) * (1 - Math.min(1, Math.max(0, drag.get()) / screen)),
  }));
  const sheetStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.get(), transform: [{ translateY: Math.max(0, drag.get()) }] }
      : { transform: [{ translateY: (1 - progress.get()) * screen + drag.get() }] },
  );

  return (
    <View
      pointerEvents={visible ? "box-none" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={styles.avoider} pointerEvents="box-none">
        <Animated.View
          accessibilityViewIsModal={visible}
          style={[
            styles.sheet,
            { backgroundColor: colors.raised, maxHeight: screen - insets.top - 8 },
            sheetStyle,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={styles.grabberArea} accessibilityElementsHidden importantForAccessibility="no">
              <View style={[styles.grabber, { backgroundColor: colors.outline }]} />
            </View>
          </GestureDetector>
          <ScrollView
            bounces={false}
            overScrollMode="never"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  avoider: { flex: 1, justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  // Alça do Figma: 36 × 5 em cor/contorno a 60%, 8 abaixo do topo; o toque é a faixa inteira.
  grabberArea: { height: 24, alignItems: "center", paddingTop: 8 },
  grabber: { width: 36, height: 5, borderRadius: 2.5, opacity: 0.6 },
  scroll: { flexGrow: 0 },
  // Figma: 32 entre a alça (que termina em 13) e o cabeçalho.
  content: { paddingHorizontal: 20, paddingTop: 21 },
});
