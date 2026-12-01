import { useCallback, useState } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { FadeIn, useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSessao } from "@/data/auth/auth-provider";
import { resultadoDoEnvio, type ResultadoEnvio } from "@/data/auth/mensagens";
import { cssEaseOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { AuthSheet } from "./auth-sheet";
import { LinkSent, LoginForm, RecoverForm, SignupForm } from "./auth-forms";
import { WelcomeDishes } from "./welcome-dishes";

type Panel = "login" | "signup" | "recover" | "sent";

// Os envios vão para a Sessao (P0-8). Ao entrar, o guard da navegação (app/_layout) troca o login pelo app.
const SESSAO_EXPIRADA = "Sua sessão expirou. Entre novamente.";
// A API ainda não tem recuperação de senha (fase 6): melhor dizer do que fingir que o link foi enviado.
const RECUPERACAO_EM_BREVE = "A recuperação de senha chega em breve.";

async function enviar(acao: "entrar" | "cadastrar", fazer: () => Promise<void>): Promise<ResultadoEnvio> {
  try {
    await fazer();
    return "ok";
  } catch (erro) {
    return resultadoDoEnvio(erro, acao);
  }
}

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
  const { sessao, motivo } = useSessao();
  const expirou = motivo === "expirou";
  // Sessão expirada: o login já abre, com o aviso.
  const [panel, setPanel] = useState<Panel | null>(expirou ? "login" : null);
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
              aviso={expirou ? SESSAO_EXPIRADA : null}
              onClose={close}
              onSignup={() => open("signup")}
              onForgot={(typed) => {
                setEmail(typed);
                open("recover");
              }}
              onSubmit={({ email: identificador, password }) =>
                enviar("entrar", () => sessao.entrar(identificador, password))
              }
            />
          ) : shown === "signup" ? (
            <SignupForm
              onClose={close}
              onSubmit={({ name, username, email: emailDigitado, password }) =>
                enviar("cadastrar", () => sessao.cadastrar({ nome: name, username, email: emailDigitado, senha: password }))
              }
            />
          ) : shown === "recover" ? (
            <RecoverForm
              initialEmail={email}
              onClose={close}
              onBack={() => open("login")}
              onSubmit={async (typed) => {
                setEmail(typed);
                return RECUPERACAO_EM_BREVE;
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
