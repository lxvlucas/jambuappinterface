import { useState, type ComponentRef, type RefObject } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { type as typography } from "@/design/tokens";
import { commentDraft } from "@/domain/comment-draft";
import type { Comment } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";

type Props = {
  avatarUrl: string | null;
  /** Comentário sendo respondido: aparece num cartão acima do campo, com X para cancelar. */
  replyTo: Comment | null;
  onCancelReply: () => void;
  /** Recebe o texto aparado; resolve quando publicou (o campo só limpa depois). */
  onSend: (text: string) => Promise<void>;
  sending: boolean;
  inputRef?: RefObject<ComponentRef<typeof TextInput> | null>;
  autoFocus?: boolean;
  onFocus?: () => void;
  onBlur?: (empty: boolean) => void;
};

/**
 * Campo de comentário: a barra Frost do Figma ("Poste o que achou") como campo de verdade.
 * Enviar só acende com texto válido (commentDraft); perto do limite aparece o contador.
 */
export function CommentComposer({
  avatarUrl,
  replyTo,
  onCancelReply,
  onSend,
  sending,
  inputRef,
  autoFocus,
  onFocus,
  onBlur,
}: Props) {
  const { colors } = useJambuTheme();
  const [text, setText] = useState("");
  const draft = commentDraft(text);
  const canSend = draft.canSend && !sending;

  const send = async () => {
    if (!canSend) return;
    await onSend(text.trim());
    setText("");
  };

  return (
    <View style={styles.wrap}>
      {replyTo ? (
        <GlassSurface variant="frost" interactive={false} style={styles.reply}>
          <Avatar uri={replyTo.avatarUrl || null} size={24} />
          <View style={styles.replyBody}>
            <AppText variant="feedMeta" tone="muted" numberOfLines={1}>
              Respondendo a {replyTo.name}
            </AppText>
            <AppText variant="postComment" numberOfLines={2}>
              {replyTo.text}
            </AppText>
          </View>
          <Pressable
            onPress={onCancelReply}
            accessibilityRole="button"
            accessibilityLabel="Cancelar resposta"
            hitSlop={8}
          >
            <Icon name="close" size={36} />
          </Pressable>
        </GlassSurface>
      ) : null}
      <GlassSurface variant="frost" interactive={false} style={styles.bar}>
        <Avatar uri={avatarUrl} size={28} />
        <TextInput
          ref={inputRef}
          value={text}
          onChangeText={setText}
          onFocus={onFocus}
          onBlur={() => onBlur?.(text.trim().length === 0)}
          placeholder="Poste o que achou"
          placeholderTextColor={colors.muted}
          multiline
          autoFocus={autoFocus}
          maxFontSizeMultiplier={1.6}
          accessibilityLabel={replyTo ? `Responder a ${replyTo.name}` : "Escrever comentário"}
          style={[typography.postControl, styles.input, { color: colors.ink }]}
        />
        <Pressable
          onPress={() => void send()}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Enviar comentário"
          accessibilityState={{ disabled: !canSend }}
          style={styles.send}
        >
          <Icon name="send" size={20} color={canSend ? colors.action : colors.muted} />
        </Pressable>
      </GlassSurface>
      {draft.remaining === null ? null : (
        <AppText
          variant="feedMeta"
          tone={draft.remaining < 0 ? "error" : "muted"}
          style={styles.counter}
          accessibilityLiveRegion="polite"
        >
          {draft.remaining < 0
            ? `${-draft.remaining} caracteres acima do limite`
            : `${draft.remaining} caracteres restantes`}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  reply: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  replyBody: { flex: 1, gap: 2 },
  bar: {
    minHeight: 52,
    borderRadius: 26,
    paddingLeft: 10,
    paddingRight: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  input: { flex: 1, maxHeight: 100, paddingVertical: 14 },
  send: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  counter: { textAlign: "right", paddingHorizontal: 14 },
});
