import { Image } from "expo-image";
import { Pressable, StyleSheet, View } from "react-native";
import type { RestaurantRow } from "@/data/eatlist-queries";
import { pictures } from "@/data/fixtures/pictures";
import { useJambuTheme } from "@/design/theme";
import { formatMealRating, type Person } from "@/domain/jambu";
import { neighborhoodOf } from "@/domain/explore";
import { formatCount } from "@/domain/meals";
import { OverallGauge } from "@/features/meal/overall-gauge";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";

/** Figma "Eatlist · Restaurantes": foto de 56, nome, "Bairro · N avaliações" e o Overall. */
export function RestaurantListRow({ row }: { row: RestaurantRow }) {
  const { colors } = useJambuTheme();
  const { restaurant } = row;
  const meta = [neighborhoodOf(restaurant.location), `${formatCount(row.reviews)} ${row.reviews === 1 ? "avaliação" : "avaliações"}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      onPress={() => pushOnce(`/restaurant/${restaurant.id}`)}
      accessibilityRole="link"
      accessibilityLabel={`${restaurant.name}, ${meta}${row.average === null ? "" : `, média ${formatMealRating(row.average)}`}`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.thumb, { backgroundColor: colors.surface }]}>
        {row.coverUrl ? (
          <Image source={pictures[row.coverUrl] ?? { uri: row.coverUrl }} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
        ) : (
          <Icon name="map-pin" size={20} color={colors.muted} />
        )}
      </View>
      <View style={styles.text}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {restaurant.name}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
          {meta}
        </AppText>
      </View>
      <OverallGauge rating={row.average} animated={false} />
    </Pressable>
  );
}

/** Pessoa nos resultados da busca: avatar, nome e @ (sem quadro no Figma). */
export function PersonRow({ person }: { person: Person }) {
  return (
    <Pressable
      onPress={() => pushOnce(`/user/${person.id}`)}
      accessibilityRole="link"
      accessibilityLabel={`${person.name}, ${person.username}`}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <Avatar uri={person.avatarUrl || null} size={48} />
      <View style={styles.text}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {person.name}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
          {person.username}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  thumb: { width: 56, height: 56, borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  text: { flex: 1, gap: 2 },
});
