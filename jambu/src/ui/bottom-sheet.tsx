import type { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";

type Props = { visible: boolean; title: string; onClose: () => void; children: ReactNode };

/**
 * Folha de baixo simples (link da crítica, marcar prato, criar lista): sobe com o sistema,
 * acompanha o teclado e fecha tocando fora. Sem quadro próprio no Figma.
 */
export function BottomSheet({ visible, title, onClose, children }: Props) {
  const { colors } = useJambuTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <AppText variant="reviewHeader" accessibilityRole="header">
            {title}
          </AppText>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.45)" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 32, gap: 12 },
});
