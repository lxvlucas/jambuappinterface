import { Image } from "expo-image";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { useReducedMotion, type CSSStyle } from "react-native-reanimated";
import { cssEaseOut } from "@/design/easing";
import { useJambuTheme } from "@/design/theme";
import { formatRating } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Stars } from "@/ui/stars";
import { useContentWidth } from "@/ui/shell-layout";

// Figma "Login · 01 · Boas-vindas" › Pratos: dois "Jambu / Prato" de 210 × 256, inclinados -6° e
// +5°, centros a ±45 do meio da tela (medidos na tela de 393). Abaixo de 393 tudo escala junto.
const designWidth = 393;
const card = { width: 210, height: 256, radius: 22 };

type Dish = {
  name: string;
  rating: number;
  /** require() de um arquivo local (número do bundler). */
  photo: number;
  /** Centro do card em relação ao centro da área, no tamanho do Figma. */
  x: number;
  y: number;
  rotate: number;
  /** Entrada do Figma: sobe `rise` e endireita `tilt` graus a mais até a inclinação final. */
  rise: number;
  tilt: number;
  delay: number;
};

const dishes: Dish[] = [
  {
    name: "Pizza da casa",
    rating: 4.5,
    photo: require("@/assets/images/login/pizza.jpg"),
    x: -45,
    y: 11,
    rotate: -6,
    rise: 28,
    tilt: -4,
    delay: 80,
  },
  {
    name: "Katsu curry",
    rating: 4.5,
    photo: require("@/assets/images/login/katsu.jpg"),
    x: 45,
    y: -9,
    rotate: 5,
    rise: 40,
    tilt: 4,
    delay: 0,
  },
];

// Figma › Animações: 600 ms ease.out na posição e na inclinação; a opacidade chega antes (360 ms).
const enterDuration = 600;

function entrance(dish: Dish, reduced: boolean): CSSStyle<ViewStyle> {
  const rest = [{ rotate: `${dish.rotate}deg` }];
  if (reduced) {
    return {
      transform: rest,
      animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
      animationDuration: 360,
      animationDelay: dish.delay,
      animationFillMode: "backwards",
    };
  }
  return {
    transform: rest,
    animationName: {
      from: { opacity: 0, transform: [{ translateY: dish.rise }, { rotate: `${dish.rotate + dish.tilt}deg` }] },
      "60%": { opacity: 1 },
      to: { opacity: 1, transform: [{ translateY: 0 }, { rotate: `${dish.rotate}deg` }] },
    },
    animationDuration: enterDuration,
    animationDelay: dish.delay,
    animationTimingFunction: cssEaseOut,
    animationFillMode: "backwards",
  };
}

/** Os dois pratos inclinados das boas-vindas. Decorativos: fora do leitor de tela. */
export function WelcomeDishes() {
  const width = useContentWidth();
  const reduced = useReducedMotion();
  const scale = Math.min(1, width / designWidth);
  return (
    <View style={styles.area} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {dishes.map((dish) => (
        <Animated.View
          key={dish.name}
          style={[
            styles.slot,
            {
              width: card.width * scale,
              height: card.height * scale,
              marginLeft: (dish.x - card.width / 2) * scale,
              marginTop: (dish.y - card.height / 2) * scale,
            },
            entrance(dish, reduced),
          ]}
        >
          <DishCard dish={dish} scale={scale} />
        </Animated.View>
      ))}
    </View>
  );
}

function DishCard({ dish, scale }: { dish: Dish; scale: number }) {
  const { colors } = useJambuTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: card.radius * scale }]}>
      <Image source={dish.photo} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
      {/* Degradê do "Jambu / Prato": transparente → preto a 89% nos últimos 99 px. */}
      <View
        style={[
          styles.fade,
          { height: 99 * scale, backgroundImage: "linear-gradient(to bottom, #00000000 0%, #000000 89%)" },
        ]}
      />
      <View style={[styles.caption, { height: 99 * scale, paddingTop: 12 * scale }]}>
        <AppText
          variant="reviewCardName"
          numberOfLines={1}
          maxFontSizeMultiplier={1}
          style={[styles.name, { fontSize: 17.2 * scale, lineHeight: 24.6 * scale }]}
        >
          {dish.name}
        </AppText>
        <AppText
          variant="reviewCardRating"
          maxFontSizeMultiplier={1}
          style={{ fontSize: 29.5 * scale, lineHeight: 34.4 * scale }}
        >
          {formatRating(dish.rating)}
        </AppText>
        <Stars rating={dish.rating} size={12.3 * scale} gap={2.5 * scale} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, minHeight: 280 },
  // Cada card é posicionado pelo centro: ancorado no meio da área e deslocado pelas margens.
  slot: { position: "absolute", left: "50%", top: "50%" },
  card: { flex: 1, overflow: "hidden" },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
  caption: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center", paddingHorizontal: 8 },
  name: { textAlign: "center", alignSelf: "stretch" },
});
