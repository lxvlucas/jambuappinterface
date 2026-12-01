import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  /** "tall": quase a tela toda (Escolher posts). Sem isso, a altura do conteúdo (Nova lista). */
  tall?: boolean;
  /** X, toque fora e arrastar para baixo. */
  onClose: () => void;
  /** Voltar do Android; sem isso, fecha. */
  onBack?: () => void;
  children: ReactNode;
};

const settle = { duration: 300, dampingRatio: 1 } as const;

/**
 * Janela de baixo das listas (Figma "Janela · Nova lista" / "Janela · Escolher posts"):
 * cantos de 24, alça, título com subtítulo e X de 48. Arrastar a alça ou o título para baixo
 * fecha (por distância ou por um puxão rápido); soltar antes volta com mola.
 */
export function ListSheet({ visible, title, subtitle, tall = false, onClose, onBack, children }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const dragY = useSharedValue(0);

  const drag = Gesture.Pan()
    .onUpdate((event) => {
      dragY.set(Math.max(0, event.translationY));
    })
    .onEnd((event) => {
      if (event.translationY > 120 || event.velocityY > 800) {
        scheduleOnRN(onClose);
      } else {
        dragY.set(withSpring(0, { ...settle, velocity: event.velocityY }));
      }
    });
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      navigationBarTranslucent
      onShow={() => dragY.set(0)}
      onRequestClose={onBack ?? onClose}
    >
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.fill, styles.end]}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} accessibilityLabel="Fechar" />
          <Animated.View
            style={[
              styles.sheet,
              { backgroundColor: colors.background, paddingBottom: insets.bottom + 8 },
              tall && { height: screen - insets.top - 12 },
              sheetStyle,
            ]}
          >
            <GestureDetector gesture={drag}>
              <View>
                <View style={styles.grabberArea}>
                  <View style={[styles.grabber, { backgroundColor: colors.ink }]} />
                </View>
                <View style={styles.header}>
                  <View style={styles.titles}>
                    <AppText variant="postSection" accessibilityRole="header" numberOfLines={1}>
                      {title}
                    </AppText>
                    {subtitle ? (
                      <AppText variant="reviewHint" tone="muted" numberOfLines={1}>
                        {subtitle}
                      </AppText>
                    ) : null}
                  </View>
                  <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar">
                    <Icon name="close" size={48} />
                  </Pressable>
                </View>
              </View>
            </GestureDetector>
            {children}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  end: { justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: "hidden" },
  grabberArea: { height: 24, alignItems: "center", paddingTop: 8 },
  grabber: { width: 36, height: 4, borderRadius: 2 },
  header: { height: 48, marginHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 8 },
  titles: { flex: 1 },
});
