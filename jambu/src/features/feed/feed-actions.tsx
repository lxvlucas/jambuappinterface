import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { BookmarkIcon, HeartIcon } from "@/ui/reactions/reaction-icons";
import { RollingCount } from "@/ui/reactions/rolling-count";

// Figma "Ações da publicação": faixa visual de 20 px, ícones de 14 px, alvos de 44 × 44.
const hitSlop = { top: 12, bottom: 12, left: 0, right: 0 };
const iconSize = 14;

type ActionProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  /** Curtir e salvar: háptico leve no toque (motion.md). */
  haptic?: boolean;
  onPress?: () => void;
  children: ReactNode;
};

function Action({ label, selected, disabled = false, haptic = false, onPress, children }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      hitSlop={hitSlop}
      onPress={() => {
        if (haptic) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      style={styles.action}
    >
      {children}
    </Pressable>
  );
}

type Props = {
  mealId: string;
  comments: number;
  likes: number;
  liked: boolean;
  saved: boolean;
  onComment: () => void;
  onLike: () => void;
  onSave: () => void;
  /** Mais opções (hoje só "Apagar post", nos próprios posts). Sem ela, o botão fica desabilitado. */
  onMore?: () => void;
};

export function FeedActions({ mealId, comments, likes, liked, saved, onComment, onLike, onSave, onMore }: Props) {
  const { colors } = useJambuTheme();
  return (
    <View style={styles.row}>
      <Action label={`Comentários, ${comments}`} onPress={onComment}>
        <Icon name="message-circle" size={iconSize} color={colors.muted} />
        <AppText variant="feedMeta" tone="muted">
          {comments}
        </AppText>
      </Action>
      <Action label={`${liked ? "Descurtir" : "Curtir"}, ${likes}`} selected={liked} haptic onPress={onLike}>
        <HeartIcon active={liked} itemId={mealId} size={iconSize} />
        <RollingCount value={likes} itemId={mealId} active={liked} />
      </Action>
      <Action label={saved ? "Remover da Eatlist" : "Salvar na Eatlist"} selected={saved} haptic onPress={onSave}>
        <BookmarkIcon active={saved} itemId={mealId} size={iconSize} />
      </Action>
      {/* Nos posts dos outros o menu ainda não tem opções: fica visível e desabilitado. */}
      <Action label="Mais opções" disabled={!onMore} onPress={onMore}>
        <Icon name="more-horizontal" size={iconSize} color={colors.muted} />
      </Action>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  action: {
    minWidth: 44,
    height: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
