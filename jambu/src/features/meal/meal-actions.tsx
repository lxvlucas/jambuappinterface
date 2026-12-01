import * as Haptics from "expo-haptics";
import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { Icon } from "@/ui/icon";
import { BookmarkIcon, HeartIcon } from "@/ui/reactions/reaction-icons";
import { RollingCount } from "@/ui/reactions/rolling-count";

type Props = {
  mealId: string;
  likes: number;
  liked: boolean;
  saved: boolean;
  onLike: () => void;
  onSave: () => void;
};

/**
 * Ações da crítica (Figma "Ações da crítica"): curtir com contagem à esquerda; salvar e mais
 * opções à direita. Ícones de 18 em alvos de 44. Curtir e salvar animam como no feed (motion.md).
 */
export function MealActions({ mealId, likes, liked, saved, onLike, onSave }: Props) {
  const { colors } = useJambuTheme();
  const press = (action: () => void) => () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    action();
  };
  return (
    <View style={styles.row}>
      <Pressable
        onPress={press(onLike)}
        accessibilityRole="button"
        accessibilityLabel={`${liked ? "Descurtir" : "Curtir"}, ${likes}`}
        accessibilityState={{ selected: liked }}
        style={styles.like}
      >
        <HeartIcon active={liked} itemId={mealId} size={18} />
        <RollingCount value={likes} itemId={mealId} active={liked} />
      </Pressable>
      <View style={styles.spacer} />
      <Pressable
        onPress={press(onSave)}
        accessibilityRole="button"
        accessibilityLabel={saved ? "Remover da Eatlist" : "Salvar na Eatlist"}
        accessibilityState={{ selected: saved }}
        style={styles.square}
      >
        <BookmarkIcon active={saved} itemId={mealId} size={18} />
      </Pressable>
      {/* Menu de opções ainda sem desenho: visível e desabilitado, como no feed. */}
      <View accessible accessibilityRole="button" accessibilityLabel="Mais opções" accessibilityState={{ disabled: true }} style={styles.square}>
        <Icon name="more-horizontal" size={18} color={colors.muted} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  like: { width: 68, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  spacer: { flex: 1 },
  square: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
