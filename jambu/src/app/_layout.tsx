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
import { QueryProvider } from "@/data/query-provider";
import { JambuThemeProvider, useJambuTheme } from "@/design/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

function RootNavigator() {
  const { colors, dark } = useJambuTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    // O tema do navigator pinta o fundo das cenas nativas e evita o flash branco na transição.
    <ThemeProvider
      value={{
        ...base,
        colors: { ...base.colors, background: colors.background, card: colors.background },
      }}
    >
      <StatusBar style={dark ? "light" : "dark"} />
      {Platform.OS === "android" ? <AndroidStack /> : <NativeStack />}
    </ThemeProvider>
  );
}

/**
 * iOS: pilha nativa. O push do post já é o do sistema — o post desliza por cima e, ao voltar,
 * sai para a direita revelando o feed.
 */
function NativeStack() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="review" options={{ presentation: "fullScreenModal" }} />
      {/* Login: tela cheia por cima de tudo, sem o gesto de voltar (só os botões da tela). */}
      <Stack.Screen name="login" options={{ presentation: "fullScreenModal", gestureEnabled: false }} />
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
    </Stack>
  );
}

/**
 * Android: pilha em JS (React Navigation) com o deslize do iOS (forHorizontalIOS). Na pilha
 * nativa do Android, a tela que sai é desmontada no começo da volta: o post "sumia" e o feed
 * entrava sozinho. Aqui o post fica montado por cima até o fim e sai para a direita revelando o
 * feed, igual ao iPhone. A animação roda no driver nativo.
 */
function AndroidStack() {
  const { colors } = useJambuTheme();
  return (
    <JsStack
      screenOptions={{
        headerShown: false,
        ...TransitionPresets.SlideFromRightIOS,
        cardStyle: { backgroundColor: colors.background },
      }}
    >
      <JsStack.Screen name="(tabs)" />
      <JsStack.Screen name="review" options={{ ...TransitionPresets.ModalSlideFromBottomIOS }} />
      <JsStack.Screen name="login" options={{ ...TransitionPresets.ModalSlideFromBottomIOS, gestureEnabled: false }} />
      <JsStack.Screen
        name="comments/[mealId]"
        options={{
          presentation: "transparentModal",
          animation: "none",
          gestureEnabled: false,
          cardStyle: { backgroundColor: "transparent" },
        }}
      />
    </JsStack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Figtree: require("@/assets/fonts/Figtree.ttf"),
  });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        {/* Teclado acompanhado frame a frame (KeyboardStickyView no campo de comentário). */}
        <KeyboardProvider>
          <JambuThemeProvider>
            <QueryProvider>
              <RootNavigator />
            </QueryProvider>
          </JambuThemeProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
