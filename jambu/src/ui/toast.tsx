import { useSyncExternalStore } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { FadeOut, useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";
import { Icon } from "./icon";
import { useNavBarInset } from "./nav-bar";
import { createToastStore } from "./toast-store";

// Um aviso por vez para o app inteiro (ex.: "Post publicado!" ao voltar para o feed).
const store = createToastStore(2500);

export const showToast = store.show;

// motion.md "Aviso/toast": entra com opacidade + 8 px em 200 ms; sai em 160 ms.
const enter = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: motion.enterDistance }] },
    to: { opacity: 1, transform: [{ translateY: 0 }] },
  },
  animationDuration: motion.fast,
  animationTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;
const fadeIn = { ...enter, animationName: { from: { opacity: 0 }, to: { opacity: 1 } } } satisfies CSSStyle<ViewStyle>;

/** Fica nas abas, logo acima da navbar (Figma "Feed · avaliação publicada"). */
export function ToastHost() {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  const bottom = useNavBarInset() + 8;
  const toast = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  if (!toast) return null;
  const success = toast.tone === "success";
  return (
    <View pointerEvents="none" style={[styles.dock, { bottom }]}>
      <Animated.View
        key={toast.id}
        exiting={FadeOut.duration(160)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.toast,
          reduced ? fadeIn : enter,
          { backgroundColor: success ? colors.action : colors.raised },
        ]}
      >
        <View style={[styles.mark, { borderColor: success ? colors.onAction : colors.error }]}>
          <Icon name="check" size={12} color={success ? colors.onAction : colors.error} />
        </View>
        <AppText variant="postControl" tone={success ? "onAction" : "ink"}>
          {toast.message}
        </AppText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: "absolute", left: 16, right: 16 },
  toast: { minHeight: 36, borderRadius: 18, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
});
