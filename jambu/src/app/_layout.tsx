import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Stack as JsStack, TransitionPresets } from "expo-router/js-stack";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { SessaoProvider, useSessao } from "@/data/auth/auth-provider";
import { QueryProvider } from "@/data/query-provider";
import { JambuThemeProvider, useJambuTheme } from "@/design/theme";
import type { ErrorBoundaryProps } from "expo-router";
import { RouteError } from "@/features/route-error/route-error";
import { DesktopShell } from "@/ui/desktop-shell";
import { acompanharTeclado, type JanelaComTeclado } from "@/ui/teclado-web";

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Rotas que exigem sessão (o guard leva ao login quando ela acaba). O login só existe sem sessão. */
const ROTAS_COM_SESSAO = ["meal/[id]", "restaurant/[id]", "user/[id]", "list/[id]", "notifications", "settings", "edit-profile"] as const;

function RootNavigator() {
  const { colors, dark } = useJambuTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const { estado } = useSessao();
  const queryClient = useQueryClient();
  const entrou = estado === "entrou";
  // Saiu (ou a sessão expirou): nada da conta anterior fica no cache de dados.
  useEffect(() => {
    if (estado === "saiu") queryClient.clear();
  }, [estado, queryClient]);
  // A splash fica até a sessão saber se entra ou não: quem já está logado não vê o login piscar.
  useEffect(() => {
    if (estado !== "carregando") SplashScreen.hideAsync().catch(() => {});
  }, [estado]);
  if (estado === "carregando") return null;
  return (
    // O tema do navigator pinta o fundo das cenas nativas e evita o flash branco na transição.
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: colors.background, card: colors.background },
      }}
    >
      <StatusBar style={dark ? "light" : "dark"} />
      {/* Web no PC: navegação e perfil nas laterais, telas na coluna central. */}
      <DesktopShell signedIn={entrou}>
        {Platform.OS === "android" ? <AndroidStack entrou={entrou} /> : <NativeStack entrou={entrou} />}
      </DesktopShell>
    </ThemeProvider>
  );
}

/**
 * iOS: pilha nativa. O push do post já é o do sistema — o post desliza por cima e, ao voltar,
 * sai para a direita revelando o feed.
 */
function NativeStack({ entrou }: { entrou: boolean }) {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={entrou}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="review" options={{ presentation: "fullScreenModal" }} />
        {/* Comentários: sheet próprio (features/meal/comments-sheet). A tela é transparente e sem
            animação do sistema; a entrada, o arraste e a saída são todos do sheet. */}
        <Stack.Screen
          name="comments/[mealId]"
          options={{
            presentation: "transparentModal",
            animation: "none",
            gestureEnabled: false,
            contentStyle: { backgroundColor: "transparent" },
          }}
        />
        {ROTAS_COM_SESSAO.map((name) => <Stack.Screen key={name} name={name} />)}
      </Stack.Protected>
      {/* Login: sem sessão, é a única tela; sem gesto de voltar (só os botões da tela). */}
      <Stack.Protected guard={!entrou}>
        <Stack.Screen name="login" options={{ gestureEnabled: false }} />
      </Stack.Protected>
    </Stack>
  );
}

/**
 * Android: pilha em JS (React Navigation) com o deslize do iOS (forHorizontalIOS). Na pilha
 * nativa do Android, a tela que sai é desmontada no começo da volta: o post "sumia" e o feed
 * entrava sozinho. Aqui o post fica montado por cima até o fim e sai para a direita revelando o
 * feed, igual ao iPhone. A animação roda no driver nativo.
 */
function AndroidStack({ entrou }: { entrou: boolean }) {
  const { colors } = useJambuTheme();
  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
        cardStyle: { backgroundColor: colors.background },
      }}
    >
      <JsStack.Protected guard={entrou}>
        <JsStack.Screen name="(tabs)" />
        <JsStack.Screen name="review" options={{ ...TransitionPresets.ModalSlideFromBottomIOS }} />
        <JsStack.Screen
          name="comments/[mealId]"
          options={{
            presentation: "transparentModal",
            animation: "none",
            gestureEnabled: false,
            cardStyle: { backgroundColor: "transparent" },
          }}
        />
        {ROTAS_COM_SESSAO.map((name) => <JsStack.Screen key={name} name={name} />)}
      </JsStack.Protected>
      <JsStack.Protected guard={!entrou}>
        <JsStack.Screen name="login" options={{ gestureEnabled: false }} />
      </JsStack.Protected>
    </JsStack>
  );
}

/** Erro em qualquer tela sem boundary próprio: tela de erro com "Tentar de novo" (Expo Router). */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <RouteError retry={retry} />;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Figtree: require("@/assets/fonts/Figtree.ttf"),
  });
  // Web: o teclado do Safari do iPhone não encolhe a página (o react-native-keyboard-controller só age no celular).
  useEffect(() => (Platform.OS === "web" ? acompanharTeclado(window as unknown as JanelaComTeclado) : undefined), []);
  // A splash some no RootNavigator, quando a sessão já sabe se entra ou não.
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {/* Teclado acompanhado frame a frame (KeyboardStickyView no campo de comentário). */}
        <KeyboardProvider>
          <JambuThemeProvider>
            <QueryProvider>
              <SessaoProvider>
                <RootNavigator />
              </SessaoProvider>
            </QueryProvider>
          </JambuThemeProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
