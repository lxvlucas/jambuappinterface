import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Keyboard, Pressable, StyleSheet, View, type TextInput } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApagarPost, useToggleLike, useToggleSave } from "@/data/feed-queries";
import { respostasDisponiveis, useAddComment, useMeal, useToggleFollow, type MealDetail } from "@/data/meal-queries";
import { useJambuTheme } from "@/design/theme";
import { commentThreads } from "@/domain/comment-threads";
import { averageRating, type Comment } from "@/domain/jambu";
import { StateMessage } from "@/features/feed/feed-states";
import { PhotoViewer } from "@/features/media/photo-viewer";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { FollowButton } from "@/ui/follow-button";
import { Icon } from "@/ui/icon";
import { SkeletonPulse } from "@/ui/skeleton";
import { CommentComposer } from "./comment-composer";
import { CommentThreadView } from "./comment-thread-view";
import { DishPhotos } from "@/features/feed/dish-photos";
import { perguntarEApagar } from "./apagar-post";
import { MealActions } from "./meal-actions";
import { OverallGauge } from "./overall-gauge";
import { ReviewBody } from "./review-body";
import { pushOnce } from "@/ui/navigate";
import { useContentWidth } from "@/ui/shell-layout";

type Props = { id: string; backLabel: string };

function BackRow({ label }: { label: string }) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel={`Voltar para ${label}`}
      style={styles.back}
    >
      <View style={styles.backIcon}>
        <Icon name="chevron-left" size={20} color={colors.ink} />
      </View>
      <AppText variant="postSection">{label}</AppText>
    </Pressable>
  );
}

// Margem da fileira de pratos do post (a mesma do texto): parada, a primeira foto alinha com ele.
const postMargin = 16;

function PostHeader({ detail, backLabel, onOpenDish }: {
  detail: MealDetail;
  backLabel: string;
  onOpenDish: (index: number) => void;
}) {
  const follow = useToggleFollow();
  const like = useToggleLike();
  const save = useToggleSave();
  const apagar = useApagarPost();
  const { colors } = useJambuTheme();
  const width = useContentWidth();
  const { meal } = detail;
  const commentCount = meal.comments.length;
  return (
    <View>
      <BackRow label={backLabel} />
      <View style={styles.authorBlock}>
        <View style={styles.authorRow}>
          <Pressable
            onPress={() => pushOnce(`/user/${meal.user.id}`)}
            accessibilityRole="link"
            accessibilityLabel={`Perfil de ${meal.user.name}`}
            style={styles.author}
          >
            <Avatar uri={meal.user.avatarUrl || null} size={36} />
            <View>
              <AppText variant="postAuthor" numberOfLines={1}>
                {meal.user.name}
              </AppText>
              <AppText variant="feedMeta" tone="muted" numberOfLines={1}>
                {meal.user.username}
              </AppText>
            </View>
          </Pressable>
          {detail.mine ? null : (
            <FollowButton following={detail.following} onPress={() => follow.mutate(meal.user.id)} />
          )}
        </View>
        <View style={styles.restaurantRow}>
          <Pressable
            onPress={() => pushOnce(`/restaurant/${meal.restaurant.id}`)}
            accessibilityRole="link"
            style={styles.restaurant}
          >
            <Icon name="map-pin" size={15} height={15.25} color={colors.ink} />
            <AppText variant="postRestaurant" style={styles.restaurantName}>
              {meal.restaurant.name}
            </AppText>
          </Pressable>
          <OverallGauge rating={averageRating(meal)} />
        </View>
      </View>
      <View style={styles.dishes}>
        {/* Fileira como no feed, maior e até as bordas; tocar abre o prato inteiro no visualizador. */}
        <View style={styles.dishRow}>
          <DishPhotos
            dishes={meal.dishes}
            width={width - postMargin * 2}
            bleed={postMargin}
            leftBleed={postMargin}
            variant="post"
            choiceDishId={meal.choiceDishId}
            onOpen={onOpenDish}
          />
        </View>
      </View>
      <View style={styles.reviewBlock}>
        {meal.review.trim() ? (
          <View style={styles.review}>
            <AppText variant="postSection" accessibilityRole="header">
              Crítica
            </AppText>
            <ReviewBody
              text={meal.review}
              marks={meal.reviewMarks ?? []}
              onOpenDish={(dishId) => {
                const index = meal.dishes.findIndex((dish) => dish.id === dishId);
                if (index >= 0) onOpenDish(index);
              }}
            />
          </View>
        ) : null}
        <MealActions
          mealId={meal.id}
          likes={meal.stats.likesCount}
          liked={detail.liked}
          saved={detail.saved}
          onLike={() => like.mutate(meal.id)}
          onSave={() => save.mutate(meal.id)}
          onMore={detail.mine ? () => void perguntarEApagar(meal.id, apagar, () => router.back()) : undefined}
        />
        {commentCount > 0 ? (
          <>
            <View style={[styles.divider, { backgroundColor: colors.muted }]} />
            <View style={styles.commentsTitle}>
              <AppText variant="postAuthor" accessibilityRole="header">
                Comentários
              </AppText>
              <AppText variant="feedMeta" tone="muted">
                {commentCount}
              </AppText>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

function MealSkeleton() {
  const { colors } = useJambuTheme();
  const block = (width: number | "100%", height: number, radius = height / 2) => (
    <View style={{ width, height, borderRadius: radius, backgroundColor: colors.surface }} />
  );
  return (
    <SkeletonPulse style={styles.skeleton}>
      {block(120, 18)}
      {block(190, 28)}
      {block("100%", 420, 17.6)}
      {block("100%", 12)}
      {block(240, 12)}
    </SkeletonPulse>
  );
}

/** Post (Figma "Post · Petit Four"): autor, restaurante com Overall, pratos, crítica, ações e comentários. */
export function MealScreen({ id, backLabel }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const query = useMeal(id);
  // Foto em tela cheia por cima do post: o post não desmonta, a leitura continua no mesmo ponto.
  const [viewer, setViewer] = useState<number | null>(null);
  const barSpace = 52 + insets.bottom + 10;
  // Comentar no próprio post: o campo sobe com o teclado; respondendo, o comentário fica acima dele.
  const add = useAddComment();
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const reply = (comment: Comment) => {
    setReplyTo(comment);
    inputRef.current?.focus();
  };
  const send = async (text: string) => {
    await add.mutateAsync({ mealId: id, text, parentId: replyTo?.id });
    setReplyTo(null);
    Keyboard.dismiss();
  };

  let body;
  if (query.isPending) {
    body = <MealSkeleton />;
  } else if (query.isError || query.data === null) {
    body = (
      <View>
        <BackRow label={backLabel} />
        <StateMessage
          icon="no-network"
          title={query.isError ? "Sem conexão" : "Essa avaliação saiu do ar"}
          description={
            query.isError
              ? "Não deu para carregar a avaliação. Confira sua internet e tente de novo."
              : "Ela pode ter sido apagada por quem publicou. Volte e veja outras do feed."
          }
        />
      </View>
    );
  } else {
    const detail = query.data;
    body = (
      <FlashList
        data={commentThreads(detail.meal.comments)}
        keyExtractor={(thread) => thread.comment.id}
        renderItem={({ item }) => (
          <CommentThreadView thread={item} onReply={respostasDisponiveis ? reply : undefined} />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <PostHeader detail={detail} backLabel={backLabel} onOpenDish={setViewer} />
        }
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: barSpace + 24 }}
      />
    );
  }

  const detail = query.data ?? null;
  return (
    <View style={[styles.fill, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      {body}
      {detail ? (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.barFade,
              {
                backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background}F0 55%, ${colors.background})`,
              },
            ]}
          />
          {/* Com o teclado aberto, fica 8 acima dele (desconta o respiro de baixo). */}
          <KeyboardStickyView
            offset={{ opened: insets.bottom + 10 - 8 }}
            style={[styles.bar, { bottom: insets.bottom + 10 }]}
          >
            <CommentComposer
              avatarUrl={detail.viewerAvatarUrl}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              onSend={send}
              sending={add.isPending}
              inputRef={inputRef}
              onBlur={(empty) => {
                if (empty) setReplyTo(null);
              }}
            />
          </KeyboardStickyView>
          {viewer === null ? null : (
            <PhotoViewer
              view={detail}
              initialIndex={viewer}
              onClose={() => setViewer(null)}
              onComment={() => {
                setViewer(null);
                // Espera a foto sair (200 ms) para o teclado abrir no post.
                setTimeout(() => inputRef.current?.focus(), 250);
              }}
            />
          )}
        </>
      ) : null}
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  back: { height: 44, flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  backIcon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  authorBlock: { paddingHorizontal: 16, gap: 7, marginTop: 5 },
  dishRow: { paddingHorizontal: postMargin },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  author: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  restaurantRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  restaurant: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4 },
  restaurantName: { flex: 1 },
  dishes: { marginTop: 11 },
  reviewBlock: { paddingHorizontal: 16, marginTop: 13, gap: 3, marginBottom: 16 },
  review: { gap: 8 },
  divider: { height: StyleSheet.hairlineWidth },
  commentsTitle: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 13 },
  separator: { height: 16 },
  skeleton: { padding: 16, gap: 12 },
  barFade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 104 },
  bar: { position: "absolute", left: 16, right: 16 },
});
