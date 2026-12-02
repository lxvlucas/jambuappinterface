import { Pressable, StyleSheet, View } from "react-native";
import type { CommentThread } from "@/domain/comment-threads";
import type { Comment } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";

type ReplyHandler = (comment: Comment) => void;

function CommentRow({ comment, avatar, onReply }: { comment: Comment; avatar: number; onReply?: ReplyHandler }) {
  return (
    <View style={styles.row}>
      <Avatar uri={comment.avatarUrl || null} size={avatar} />
      <View style={styles.body}>
        <View style={styles.person}>
          <AppText variant="postAuthor" numberOfLines={1} style={styles.name}>
            {comment.name}
          </AppText>
          <AppText variant="feedMeta" tone="muted" numberOfLines={1} style={styles.meta}>
            {comment.username} · {comment.timeAgo}
          </AppText>
        </View>
        <AppText variant="postComment">{comment.text}</AppText>
        {onReply ? (
          <Pressable
            onPress={() => onReply(comment)}
            accessibilityRole="button"
            accessibilityLabel={`Responder a ${comment.name}`}
            hitSlop={{ top: 13, bottom: 13, left: 8, right: 24 }}
            style={styles.reply}
          >
            <AppText variant="feedMeta" tone="muted">
              Responder
            </AppText>
          </Pressable>
        ) : (
          // Sem respostas na API ainda: visível e desabilitado, com o motivo no texto e no leitor de tela.
          <View accessible accessibilityRole="button" accessibilityLabel="Responder, chega em breve" accessibilityState={{ disabled: true }} style={styles.reply}>
            <AppText variant="feedMeta" tone="muted" style={styles.replyOff}>
              Responder · em breve
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Um comentário com as respostas embaixo (recuadas). Com `onReply`, "Responder" abre o campo com a faixa de resposta;
 * sem ele (a API ainda não tem respostas), fica visível e desabilitado.
 */
export function CommentThreadView({ thread, onReply }: { thread: CommentThread; onReply?: ReplyHandler }) {
  return (
    <View style={styles.thread}>
      <CommentRow comment={thread.comment} avatar={32} onReply={onReply} />
      {thread.replies.length > 0 ? (
        <View style={styles.replies}>
          {thread.replies.map((reply) => (
            <CommentRow key={reply.id} comment={reply} avatar={24} onReply={onReply} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  thread: { paddingHorizontal: 16, gap: 12 },
  row: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  body: { flex: 1, gap: 3 },
  person: { flexDirection: "row", gap: 6, alignItems: "center" },
  name: { flexShrink: 0, maxWidth: "50%" },
  meta: { flexShrink: 1 },
  reply: { alignSelf: "flex-start" },
  replyOff: { opacity: 0.6 },
  replies: { marginLeft: 42, gap: 12 },
});
