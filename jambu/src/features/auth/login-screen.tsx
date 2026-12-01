import { router } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { FadeIn, useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cssEaseOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { AuthSheet } from "./auth-sheet";
import { LinkSent, LoginForm, RecoverForm, SignupForm } from "./auth-forms";
import { WelcomeDishes } from "./welcome-dishes";

type Panel = "login" | "signup" | "recover" | "sent";

// Sem integração com a API ainda (P0-8 do backlog, implementado pelo Lucas): os envios só esperam
// um pouco, para o estado de carregamento aparecer, e seguem. Trocar por chamadas reais lá.
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const enterApp = () => router.dismissTo("/");

// Figma "Login · 01" › Animações: a marca entra aos 200 ms (sobe 12) e as ações aos 280 ms
// (sobem 8), depois dos pratos. Roda uma vez, ao abrir.
const rise = (distance: number, delay: number, reduced: boolean): CSSStyle<ViewStyle> => ({
  animationName: reduced
    ? { from: { opacity: 0 }, to: { opacity: 1 } }
    : {
        from: { opacity: 0, transform: [{ translateY: distance }] },
        to: { opacity: 1, transform: [{ translateY: 0 }] },
      },
  animationDuration: 500,
  animationDelay: delay,
  animationTimingFunction: cssEaseOut,
  animationFillMode: "backwards",
});

/**
 * Boas-vindas + formulários (Figma "🔐 Login · iOS / Android"; o Android é o mesmo layout em 360).
 * Os formulários sobem num sheet por cima das boas-vindas; trocar entre eles troca o conteúdo
 * do mesmo sheet.
 */
export function LoginScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [panel, setPanel] = useState<Panel | null>(null);
  // O sheet guarda o último painel enquanto desce, para não trocar de conteúdo no meio da saída.
  const [shown, setShown] = useState<Panel>("login");
  const [email, setEmail] = useState("");

  const open = (next: Panel) => {
    setShown(next);
    setPanel(next);
  };
  const close = useCallback(() => setPanel(null), []);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* "Luz residual": brilho verde que nasce abaixo da tela (Figma: centro em 111% da altura). */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage:
              "radial-gradient(ellipse 100% 70% at 50% 111%, rgba(59,224,88,0.42) 0%, rgba(59,224,88,0.16) 45%, rgba(59,224,88,0) 100%)",
          },
        ]}
      />
      <View style={[styles.dishes, { paddingTop: insets.top + 26 }]}>
        <WelcomeDishes />
      </View>
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 12) + 16 }]}>
        <Animated.View style={[styles.brand, rise(12, 200, reduced)]}>
          <AppText variant="brandWordmark" accessibilityRole="header" maxFontSizeMultiplier={1.2}>
            jambu
          </AppText>
          <AppText variant="postReview" tone="muted" style={styles.center}>
            coma, avalie e compartilhe
          </AppText>
        </Animated.View>
        <Animated.View style={[styles.actions, rise(8, 280, reduced)]}>
          <Button label="Criar conta" onPress={() => open("signup")} />
          <Button label="Já tenho conta" variant="outline" onPress={() => open("login")} />
          <AppText variant="fieldHelp" tone="muted" style={styles.center}>
            Ao continuar, você aceita os Termos de uso e a Política de privacidade.
          </AppText>
        </Animated.View>
      </View>

      <AuthSheet visible={panel !== null} onClose={close}>
        <Animated.View key={shown} entering={reduced ? undefined : FadeIn.duration(200)}>
          {shown === "login" ? (
            <LoginForm
              onClose={close}
              onSignup={() => open("signup")}
              onForgot={(typed) => {
                setEmail(typed);
                open("recover");
              }}
              onSubmit={async () => {
                await wait(600);
                enterApp();
                return "ok";
              }}
            />
          ) : shown === "signup" ? (
            <SignupForm
              onClose={close}
              onSubmit={async () => {
                await wait(600);
                enterApp();
                return "ok";
              }}
            />
          ) : shown === "recover" ? (
            <RecoverForm
              initialEmail={email}
              onClose={close}
              onBack={() => open("login")}
              onSubmit={async (typed) => {
                await wait(600);
                setEmail(typed);
                open("sent");
              }}
            />
          ) : (
            <LinkSent email={email} onClose={close} onBackToLogin={() => open("login")} onResend={() => {}} />
          )}
        </Animated.View>
      </AuthSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  dishes: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 32 },
  brand: { alignItems: "center", gap: 4 },
  actions: { gap: 12 },
  center: { textAlign: "center" },
});
