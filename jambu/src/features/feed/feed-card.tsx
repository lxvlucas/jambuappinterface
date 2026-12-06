import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { averageRating, formatMealRating } from "@/domain/jambu";
import type { FeedItem } from "@/data/feed-queries";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { Icon } from "@/ui/icon";
import { Stars } from "@/ui/stars";
import { openComments } from "@/features/meal/open-comments";
import { DishPhotos } from "./dish-photos";
import { FeedActions } from "./feed-actions";
import { ReviewPreview } from "./review-preview";
import { timeAgo } from "./time-ago";
import { pushOnce } from "@/ui/navigate";

// Figma "Feed / Publicação · oficial": padding 16, avatar 40, vão 12.
export const cardPadding = 16;
const avatarSize = 40;
const avatarGap = 12;

/** Da borda esquerda da tela até a coluna de conteúdo (onde começam o nome, o texto e as fotos). */
const contentInset = cardPadding + avatarSize + avatarGap;

/** Largura útil do conteúdo do card (fotos e texto) para uma tela de largura `screenWidth`. */
export const cardContentWidth = (screenWidth: number) =>
  screenWidth - cardPadding * 2 - avatarSize - avatarGap;

type Props = {
  item: FeedItem;
  contentWidth: number;
  onLike: (mealId: string) => void;
  onSave: (mealId: string) => void;
  /** Três pontinhos → apagar; só chega a ser usado nos próprios posts. */
  onDelete: (mealId: string) => void;
  /** Toque numa foto: abre o visualizador por cima do feed. */
  onOpenPhoto: (mealId: string, index: number) => void;
};

export function FeedCard({ item, contentWidth, onLike, onSave, onDelete, onOpenPhoto }: Props) {
  const { colors } = useJambuTheme();
  const { meal, liked, saved } = item;
  const openMeal = () => pushOnce({ pathname: "/meal/[id]", params: { id: meal.id, from: "Feed" } });
  const openUser = () => pushOnce(`/user/${meal.user.id}`);
  const average = averageRating(meal);
  return (
    // O card inteiro abre o post; avatar, nome, restaurante, fotos e ações têm o próprio toque
    // (o mais interno vence). accessible={false}: o leitor de tela lê cada parte, não um bloco só.
    <Pressable onPress={openMeal} accessible={false} style={styles.card}>
      <Pressable
        onPress={openUser}
        accessibilityRole="link"
        accessibilityLabel={`Perfil de ${meal.user.name}`}
        hitSlop={4}
        style={styles.avatar}
      >
        <Avatar uri={meal.user.avatarUrl || null} size={avatarSize} />
      </Pressable>
      <View style={styles.content}>
        <View>
          <View style={styles.author}>
            <AppText
              variant="feedPerson"
              numberOfLines={1}
              style={styles.name}
              onPress={openUser}
              accessibilityRole="link"
            >
              {meal.user.name}
            </AppText>
            <AppText variant="feedMeta" tone="muted" numberOfLines={1} style={styles.username}>
              {meal.user.username}
            </AppText>
            <AppText variant="feedMeta" tone="muted">
              · {timeAgo(meal.createdAt)}
            </AppText>
          </View>
          <View style={styles.restaurantRow}>
            <Icon name="map-pin" size={15} height={15.25} color={colors.ink} />
            <Pressable
              onPress={() => pushOnce(`/restaurant/${meal.restaurant.id}`)}
              accessibilityRole="link"
              accessibilityLabel={
                average === null
                  ? meal.restaurant.name
                  : `${meal.restaurant.name}, média ${formatMealRating(average)}`
              }
              style={styles.restaurantLink}
            >
              <AppText variant="feedRestaurant" numberOfLines={1}>
                {meal.restaurant.name}
              </AppText>
            </Pressable>
            {average === null ? null : (
              <View style={styles.overall}>
                <Stars rating={average} size={12} />
              </View>
            )}
          </View>
          {meal.review.trim() ? <ReviewPreview text={meal.review} onOpen={openMeal} /> : null}
        </View>
        <DishPhotos
          dishes={meal.dishes}
          width={contentWidth}
          bleed={cardPadding}
          leftBleed={contentInset}
          choiceDishId={meal.choiceDishId}
          onOpen={(index) => onOpenPhoto(meal.id, index)}
        />
        <FeedActions
          mealId={meal.id}
          comments={meal.stats.commentsCount}
          likes={meal.stats.likesCount}
          liked={liked}
          saved={saved}
          onComment={() => openComments(meal.id)}
          onLike={() => onLike(meal.id)}
          onSave={() => onSave(meal.id)}
          onMore={item.mine ? () => onDelete(meal.id) : undefined}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", gap: avatarGap, paddingHorizontal: cardPadding },
  // Sem isto o alvo do avatar estica até a altura do card (alignItems: stretch da linha).
  avatar: { alignSelf: "flex-start" },
  content: { flex: 1, gap: 4 },
  author: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: -1 },
  name: { maxWidth: 120 },
  username: { maxWidth: 110, flexShrink: 1 },
  restaurantRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  restaurantLink: { maxWidth: 179, flexShrink: 1 },
  overall: { paddingHorizontal: 5, paddingVertical: 2 },
});
