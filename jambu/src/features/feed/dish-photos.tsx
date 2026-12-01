import { Image } from "expo-image";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { DarkSurface } from "@/design/theme";
import type { Dish } from "@/domain/jambu";
import { formatRating } from "@/domain/jambu";
import { pictures } from "@/data/fixtures/pictures";
import { AppText } from "@/ui/app-text";
import { ChoiceSeal, choiceLabel } from "@/ui/choice-seal";
import { Stars } from "@/ui/stars";
import { dishAspect } from "./dish-aspect";
import { photoGap, photoRow, type PhotoTile } from "./photo-row";

type Variant = "feed" | "post";

type Props = {
  dishes: readonly Dish[];
  /** Largura útil da fileira (feed: 309 no iPhone de 393; post: a tela menos as margens). */
  width: number;
  /** Margem à direita: a linha rolável invade a borda e mostra que há mais. */
  bleed: number;
  /**
   * Distância até a borda esquerda da tela. A linha rolável vai até lá, como no X: rolando, as
   * fotos passam por baixo da margem em vez de serem cortadas; parada, a primeira fica alinhada.
   */
  leftBleed: number;
  /** "post": fotos maiores, nome e estrelas maiores (a fileira do post, no lugar do carrossel). */
  variant?: Variant;
  /** Prato escolhido como User's Choice: ganha o selo ao lado do nome. */
  choiceDishId?: string | null;
  onOpen: (index: number) => void;
};

function DishTile({ dish, tile, big, isChoice, onPress }: {
  dish: Dish;
  tile: PhotoTile;
  big: boolean;
  isChoice: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="imagebutton"
      accessibilityLabel={`${dish.name}, nota ${formatRating(dish.rating)} de 5${choiceLabel(isChoice)}`}
      style={[styles.tile, big && styles.tileBig, { width: tile.width, height: tile.height }]}
    >
      <Image
        source={pictures[dish.imageUrl] ?? { uri: dish.imageUrl }}
        recyclingKey={dish.id}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        accessible={false}
      />
      <View style={[styles.fade, { height: big ? 154 : 130 }]} />
      {/* Texto sobre foto com fade preto: sempre a paleta escura, em qualquer tema. */}
      <DarkSurface>
        <View style={[styles.info, big ? styles.infoLarge : styles.infoSmall]}>
          <View style={styles.nameRow}>
            {isChoice ? <ChoiceSeal size={big ? 20 : 16} /> : null}
            <AppText variant="postDishName" numberOfLines={2} style={[styles.name, big ? styles.nameLarge : styles.nameSmall]}>
              {dish.name}
            </AppText>
          </View>
          <Stars rating={dish.rating} size={big ? 16 : 13} gap={1.4} />
        </View>
      </DarkSurface>
    </Pressable>
  );
}

/**
 * Fotos dos pratos, com o nome e as estrelas sobre cada uma. Aceita qualquer formato (photoRow):
 * a fileira justifica 2 fotos e rola livre com 3 ou mais — no feed e no post. Para ver um prato
 * inteiro, sem corte, toca e abre o visualizador.
 */
export function DishPhotos({ dishes, width, bleed, leftBleed, variant = "feed", choiceDishId = null, onOpen }: Props) {
  const post = variant === "post";
  const row = photoRow(
    dishes.map(dishAspect),
    width,
    // Post: fileira alta (quase a largura); feed: a altura de duas fotos 3:4 lado a lado.
    post ? { scrollHeight: width * 0.95 } : {},
  );
  const big = post || dishes.length === 1;
  const tiles = dishes.map((dish, index) => (
    <DishTile
      key={dish.id}
      dish={dish}
      tile={row.tiles[index]!}
      big={big}
      isChoice={dish.id === choiceDishId}
      onPress={() => onOpen(index)}
    />
  ));
  if (!row.scrolls) {
    return <View style={[styles.row, { height: row.height }]}>{tiles}</View>;
  }
  // Rolagem livre (sem encaixe): a fileira para onde o dedo deixou.
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="normal"
      style={{ marginLeft: -leftBleed, marginRight: -bleed }}
      contentContainerStyle={[styles.row, { paddingLeft: leftBleed, paddingRight: bleed }]}
    >
      {tiles}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: photoGap },
  tile: { borderRadius: 16, overflow: "hidden" },
  tileBig: { borderRadius: 17.6 },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.96))",
  },
  info: { position: "absolute", gap: 4 },
  infoSmall: { left: 8, right: 8, bottom: 8 },
  infoLarge: { left: 12, right: 12, bottom: 14 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { flexShrink: 1 },
  nameSmall: { fontSize: 14, lineHeight: 17 },
  nameLarge: { fontSize: 18, lineHeight: 22 },
});
