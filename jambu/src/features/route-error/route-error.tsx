import type { ErrorBoundaryProps } from "expo-router";
import { Pressable, StyleSheet, Text, useColorScheme, View } from "react-native";
import { palette } from "@/design/tokens";

/**
 * Tela de erro das rotas (ErrorBoundary do Expo Router). Usa a paleta direto, sem o provider do tema: pode ser
 * desenhada justamente quando um provider quebrou. Não mostra a mensagem técnica (pode ter detalhe interno);
 * "Tentar de novo" monta a rota outra vez.
 */
export function RouteError({ retry }: Pick<ErrorBoundaryProps, "retry">) {
  const colors = useColorScheme() === "dark" ? palette.dark : palette.light;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.ink }]}>
        Algo deu errado
      </Text>
      <Text style={[styles.text, { color: colors.muted }]}>Não foi possível mostrar esta tela. Tente de novo.</Text>
      <Pressable
        onPress={() => void retry()}
        accessibilityRole="button"
        accessibilityLabel="Tentar de novo"
        style={({ pressed }) => [styles.button, { backgroundColor: colors.action }, pressed && styles.pressed]}
      >
        <Text style={[styles.buttonText, { color: colors.onAction }]}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 12 },
  title: { fontFamily: "Figtree", fontSize: 20, fontWeight: "700", textAlign: "center" },
  text: { fontFamily: "Figtree", fontSize: 15, textAlign: "center" },
  button: { minHeight: 48, minWidth: 160, borderRadius: 24, alignItems: "center", justifyContent: "center", paddingHorizontal: 24, marginTop: 8 },
  buttonText: { fontFamily: "Figtree", fontSize: 16, fontWeight: "600" },
  pressed: { opacity: 0.8 },
});
