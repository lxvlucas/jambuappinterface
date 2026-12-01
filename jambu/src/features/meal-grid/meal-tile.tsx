import { Image } from "expo-image";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { pictures } from "@/data/fixtures/pictures";
import { DarkSurface, useJambuTheme } from "@/design/theme";
import { averageRating, formatMealRating, type Meal } from "@/domain/jambu";
import { mealCover } from "@/domain/meals";
import { OverallGauge } from "@/features/meal/overall-gauge";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";

// Figma "Meal / Tile" (perfil, restaurante, Explorar, Eatlist): foto 3:4 com cantos 12, degradê de
// 72 no pé, legenda (restaurante em até 2 linhas ou @autor em 1) e o Overall a 0,66.
export const tileGap = 4;
export const tileColumns = 3;

type Props = {
  meal: Meal;
  width: number;
  /** "restaurant": legenda com o restaurante (perfil). "author": com o @ de quem avaliou (restaurante). */
  caption: "restaurant" | "author";
  onPress: (mealId: string) => void;
  /** Troca o rótulo padrão (ex.: seletor de lista: "…, escolhido 2º"). */
  accessibilityLabel?: string;
  /** Seletor de lista: anuncia o item como escolhido. */
  selected?: boolean;
};

export const MealTile = memo(function MealTile({ meal, width, caption, onPress, accessibilityLabel, selected }: Props) {
  const { colors } = useJambuTheme();
  const cover = mealCover(meal);
  const average = averageRating(meal);
  const label = caption === "restaurant" ? meal.restaurant.name : meal.user.username;
  const many = meal.dishes.length > 1;
  return (
    <Pressable
      onPress={() => onPress(meal.id)}
      accessibilityRole="button"
      accessibilityState={selected === undefined ? undefined : { selected }}
      accessibilityLabel={accessibilityLabel ?? [
        label,
        average === null ? null : `média ${formatMealRating(average)}`,
        many ? `${meal.dishes.length} pratos` : null,
      ]
        .filter(Boolean)
        .join(", ")}
      style={[styles.tile, { width, height: (width * 4) / 3, backgroundColor: colors.surface }]}
    >
      {cover ? (
        <Image
          source={pictures[cover.imageUrl] ?? { uri: cover.imageUrl }}
          recyclingKey={cover.id}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          accessible={false}
        />
      ) : null}
      <View pointerEvents="none" style={styles.fade} />
      <DarkSurface>
        <View style={styles.footer}>
          <AppText
            variant="reviewBadge"
            numberOfLines={caption === "restaurant" ? 2 : 1}
            style={styles.caption}
          >
            {label}
          </AppText>
          <OverallGauge rating={average} scale={0.66} animated={false} />
        </View>
      </DarkSurface>
      {many ? (
        <View pointerEvents="none" style={styles.many}>
          <Icon name="stack" size={24.6} />
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  tile: { borderRadius: 12, overflow: "hidden" },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 72,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.85))",
  },
  footer: { position: "absolute", left: 8, right: 6, bottom: 4, minHeight: 28, flexDirection: "row", alignItems: "center", gap: 4 },
  caption: { flex: 1, lineHeight: 15 },
  // Figma: ícone de 20 a 7 do canto; o SVG tem 24,6 por causa da sombra em volta.
  many: { position: "absolute", top: 7 - 2.3, right: 7 - 2.3 },
});
