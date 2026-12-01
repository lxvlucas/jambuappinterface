import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";

/** Figma "Post / Seguir": pílula de 88 × 32 num alvo de 44. Alterna Seguir ↔ Seguindo. */
export function FollowButton({ following, onPress }: { following: boolean; onPress: () => void }) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: following }}
      style={styles.target}
    >
      <View style={[styles.pill, { backgroundColor: following ? colors.surface : colors.action }]}>
        <AppText variant="postControl">{following ? "Seguindo" : "Seguir"}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { width: 88, height: 44, justifyContent: "center" },
  pill: { height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
