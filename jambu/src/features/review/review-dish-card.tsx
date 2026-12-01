import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { formatRating, type Dish, type PhotoSize } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { ChoiceSeal, choiceLabel } from "@/ui/choice-seal";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { Stars } from "@/ui/stars";
import { dishCardHeight } from "./summary";

// Figma "Jambu / Prato": altura 244, cantos 21, botões de 51,5 em vidro a 14 do canto (alça de
// mover à esquerda, editar à direita), pé de 94 com degradê até o preto, nome e nota centralizados.
export const cardButtonSize = 51.462;
const cardButtonInset = 14;

/** Botão redondo sobre a foto do card (alça e lápis): vidro translúcido com o traçado Frost. */
export function CardButton({ children }: { children: ReactNode }) {
  const { colors } = useJambuTheme();
  return (
    <GlassSurface variant="frost" liquid={false} style={[styles.cardButton, { backgroundColor: colors.scrim }]}>
      {children}
    </GlassSurface>
  );
}

type Props = {
  dish: Dish;
  width: number;
  isChoice: boolean;
  onEdit: () => void;
  /** Tamanho da foto quando ela carrega (para quem calcula a largura do card). */
  onPhotoSize?: (size: PhotoSize) => void;
  /** Alça de mover, já com o gesto (a fileira cuida do arraste). */
  handle?: ReactNode;
};

/** Card do prato na tela "Sua avaliação". A largura vem de fora (proporção da foto, 176–244). */
export function ReviewDishCard({ dish, width, isChoice, onEdit, onPhotoSize, handle }: Props) {
  const { colors } = useJambuTheme();
  return (
    <View style={[styles.card, { width, backgroundColor: colors.surface }]}>
      <Image
        source={{ uri: dish.imageUrl }}
        contentFit="cover"
        style={StyleSheet.absoluteFill}
        onLoad={(event) => onPhotoSize?.({ width: event.source.width, height: event.source.height })}
        accessible={false}
      />
      <View pointerEvents="none" style={styles.fade} />
      <View style={styles.info}>
        <View style={styles.nameRow} accessible accessibilityLabel={`${dish.name}${choiceLabel(isChoice)}`}>
          {isChoice ? <ChoiceSeal size={18} /> : null}
          <AppText variant="reviewCardName" numberOfLines={1} style={styles.name}>
            {dish.name}
          </AppText>
        </View>
        <AppText variant="reviewCardRating">{formatRating(dish.rating)}</AppText>
        <Stars rating={dish.rating} size={11.696} gap={2.339} />
      </View>
      {handle ? <View style={styles.handle}>{handle}</View> : null}
      <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={`Editar ${dish.name}`} style={styles.edit}>
        <CardButton>
          <Icon name="edit" size={43.357} color={colors.ink} />
        </CardButton>
      </Pressable>
    </View>
  );
}

/** Slot "Adicionar prato" (Figma "Adicionar prato / slot vazio"). */
export function AddDishCard({ onPress }: { onPress: () => void }) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Adicionar prato"
      style={[styles.add, { backgroundColor: colors.raised }]}
    >
      <Icon name="plus-large" size={28} color={colors.ink} />
      <AppText variant="reviewStep" style={styles.center}>
        Adicionar{"\n"}prato
      </AppText>
    </Pressable>
  );
}

export const addCardWidth = 200;

const styles = StyleSheet.create({
  card: { height: dishCardHeight, borderRadius: 21.053, overflow: "hidden" },
  fade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 94,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,1) 89%)",
  },
  info: { position: "absolute", left: 8, right: 8, bottom: 12, alignItems: "center" },
  center: { textAlign: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, maxWidth: "100%" },
  name: { flexShrink: 1, textAlign: "center" },
  cardButton: {
    width: cardButtonSize,
    height: cardButtonSize,
    borderRadius: cardButtonSize / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  handle: { position: "absolute", top: cardButtonInset, left: cardButtonInset },
  edit: { position: "absolute", top: cardButtonInset, right: cardButtonInset },
  add: { width: addCardWidth, height: dishCardHeight, borderRadius: 21, alignItems: "center", justifyContent: "center", gap: 18 },
});
