import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type CSSStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useToggleLike, useToggleSave, type MealView } from "@/data/feed-queries";
import { useToggleFollow } from "@/data/meal-queries";
import { cssEaseOut, easeDrawer, easeOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { DarkSurface, useJambuTheme } from "@/design/theme";
import { formatRating } from "@/domain/jambu";
import { timeAgo } from "@/features/feed/time-ago";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { FollowButton } from "@/ui/follow-button";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon, type IconName } from "@/ui/icon";
import { ChoiceSeal, choiceLabel } from "@/ui/choice-seal";
import { BookmarkIcon, HeartIcon } from "@/ui/reactions/reaction-icons";
import { RollingCount } from "@/ui/reactions/rolling-count";
import { PageDots } from "@/ui/page-dots";
import { Stars } from "@/ui/stars";
import { ZoomGallery } from "./zoom-gallery";

type Props = {
  view: MealView;
  initialIndex: number;
  onClose: () => void;
  /** Comentar a partir da foto (o feed abre o post; o post só fecha a foto). */
  onComment: () => void;
};

// Entrada (motion.md, "Visualizador · abrir"): a foto vem de 1,12 e assenta em 1, 320 ms ease.drawer.
// Fundo e HUD chegam juntos, em 200 ms. Saída pelo X: mais rápida, 200 ms, de volta a 1,12.
const enterScale = 1.12;

// Estilos CSS do Reanimated (tipados por CSSStyle, fora do StyleSheet do RN).
const dishEnter = {
  animationName: { from: { opacity: 0 }, to: { opacity: 1 } },
  animationDuration: motion.fast,
  animationTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;
const hudTransition = {
  transitionProperty: "opacity",
  transitionDuration: motion.fast,
  transitionTimingFunction: cssEaseOut,
} satisfies CSSStyle<ViewStyle>;

function GlassAction({ icon, label, count, active, disabled, onPress, itemId }: {
  icon: IconName;
  label: string;
  count?: number;
  active?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Curtir/salvar: com isto o ícone anima como no feed (só quando o mesmo post muda). */
  itemId?: string;
}) {
  const { colors } = useJambuTheme();
  const glyph =
    itemId && icon === "heart" ? (
      <HeartIcon active={Boolean(active)} itemId={itemId} size={18} />
    ) : itemId && icon === "bookmark" ? (
      <BookmarkIcon active={Boolean(active)} itemId={itemId} size={18} />
    ) : (
      <Icon name={icon} size={18} color={active ? colors.action : colors.muted} />
    );
  return (
    <Pressable
      onPress={() => {
        if (itemId) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={count === undefined ? label : `${label}, ${count}`}
      accessibilityState={{ selected: active, disabled }}
      style={styles.actionTarget}
    >
      <GlassSurface variant="button" style={styles.actionPill}>
        {glyph}
        {count === undefined ? null : itemId ? (
          <RollingCount value={count} itemId={itemId} active={active} />
        ) : (
          <AppText variant="feedMeta" tone="muted">
            {count}
          </AppText>
        )}
      </GlassSurface>
    </Pressable>
  );
}

/**
 * Visualizador em tela cheia (Figma "Imagem · …"). É um Modal por cima da tela de origem, que
 * continua montada: ao fechar, a pessoa volta exatamente ao ponto em que estava (feed ou leitura).
 * Deslize troca de prato, toque único esconde o HUD, toque duplo ou pinça amplia, para baixo fecha.
 */
export function PhotoViewer({ view, initialIndex, onClose, onComment }: Props) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { meal } = view;
  const [index, setIndex] = useState(initialIndex);
  const [hudHidden, setHudHidden] = useState(false);
  const dragY = useSharedValue(0);
  const enter = useSharedValue(0);
  const like = useToggleLike();
  const save = useToggleSave();
  const follow = useToggleFollow();
  const dish = meal.dishes[index] ?? meal.dishes[0];
  const count = meal.dishes.length;
  // Ampliar esconde o HUD e voltar a 1× mostra; o toque único alterna sempre, com ou sem zoom.
  const hideHud = hudHidden;

  useEffect(() => {
    enter.set(withTiming(1, { duration: reduced ? motion.fast : motion.enter, easing: easeDrawer }));
  }, [enter, reduced]);

  // Fechar pelo X ou pelo "voltar" do Android: a mesma entrada ao contrário, mais curta.
  const close = () => {
    enter.set(
      withTiming(0, { duration: motion.fast, easing: easeOut }, (done) => {
        if (done) scheduleOnRN(onClose);
      }),
    );
  };

  const stage = useAnimatedStyle(() => ({
    opacity: interpolate(enter.get(), [0, 0.6, 1], [0, 1, 1]),
    transform: [{ scale: reduced ? 1 : interpolate(enter.get(), [0, 1], [enterScale, 1]) }],
  }));
  // Arrastar para baixo clareia o fundo e o HUD junto com a foto (um objeto só).
  const backdrop = useAnimatedStyle(() => ({
    opacity: Math.min(enter.get() * 1.6, 1) * (1 - Math.min(Math.abs(dragY.get()) / 500, 1) * 0.8),
  }));
  const chrome = useAnimatedStyle(() => ({
    opacity: Math.min(enter.get() * 1.6, 1) * (1 - Math.min(Math.abs(dragY.get()) / 160, 1)),
  }));

  if (!dish) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      {/* No Android o Modal é outra raiz nativa: os gestos precisam de um GestureHandlerRootView próprio. */}
      <GestureHandlerRootView style={styles.fill}>
        <DarkSurface>
          <Backdrop style={backdrop} />
          {/* Só a imagem: com o HUD escondido, a barra de status também sai. */}
          <StatusBar style="light" hidden={hideHud} animated />
          <Animated.View style={[StyleSheet.absoluteFill, stage]}>
            <ZoomGallery
              dishes={meal.dishes}
              initialIndex={initialIndex}
              onIndexChange={setIndex}
              onZoomChange={setHudHidden}
              onDismiss={onClose}
              dragY={dragY}
              onSingleTap={() => setHudHidden((hidden) => !hidden)}
            />
          </Animated.View>
          <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, chrome]}>
            <Animated.View
              pointerEvents={hideHud ? "none" : "box-none"}
              style={[StyleSheet.absoluteFill, hudTransition, { opacity: hideHud ? 0 : 1 }]}
            >
              <View pointerEvents="none" style={[styles.fadeTop, { height: 144 + insets.top }]} />
              <View pointerEvents="none" style={styles.fadeBottom} />
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Fechar foto"
                style={[styles.close, { top: insets.top + 12 }]}
              >
                <Icon name="close" size={48} />
              </Pressable>
              <Hud bottom={insets.bottom + 40}>
                {count > 1 ? <PageDots count={count} current={index} on="media" /> : null}
                <View style={styles.author}>
                  <Avatar uri={meal.user.avatarUrl || null} size={36} />
                  <View style={styles.authorText}>
                    <AppText variant="postAuthor" numberOfLines={1}>
                      {meal.user.name}
                    </AppText>
                    <AppText variant="feedMeta" numberOfLines={1} style={styles.meta}>
                      {meal.user.username} · {timeAgo(meal.createdAt)}
                    </AppText>
                  </View>
                  {view.mine ? null : (
                    <FollowButton following={view.following} onPress={() => follow.mutate(meal.user.id)} />
                  )}
                </View>
                <Animated.View key={dish.id} style={[styles.dish, reduced ? null : dishEnter]}>
                  {dish.id === meal.choiceDishId ? <ChoiceSeal size={20} /> : null}
                  <AppText
                    variant="postSection"
                    numberOfLines={2}
                    style={styles.dishName}
                    accessibilityLabel={`${dish.name}, nota ${formatRating(dish.rating)} de 5${choiceLabel(dish.id === meal.choiceDishId)}`}
                  >
                    {dish.name}
                  </AppText>
                  <Stars rating={dish.rating} size={16} gap={1.4} />
                </Animated.View>
                <View style={styles.actions}>
                  <GlassAction icon="message-circle" label="Comentários" count={meal.stats.commentsCount} onPress={onComment} />
                  <GlassAction
                    icon="heart"
                    label={view.liked ? "Descurtir" : "Curtir"}
                    count={meal.stats.likesCount}
                    active={view.liked}
                    itemId={meal.id}
                    onPress={() => like.mutate(meal.id)}
                  />
                  <GlassAction
                    icon="bookmark"
                    label={view.saved ? "Remover da Eatlist" : "Salvar na Eatlist"}
                    active={view.saved}
                    itemId={meal.id}
                    onPress={() => save.mutate(meal.id)}
                  />
                  <GlassAction icon="more-horizontal" label="Mais opções" disabled />
                </View>
              </Hud>
            </Animated.View>
          </Animated.View>
        </DarkSurface>
      </GestureHandlerRootView>
    </Modal>
  );
}

function Backdrop({ style }: { style: ReturnType<typeof useAnimatedStyle> }) {
  const { colors } = useJambuTheme();
  return <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }, style]} />;
}

function Hud({ bottom, children }: { bottom: number; children: ReactNode }) {
  return <View style={[styles.hud, { bottom }]}>{children}</View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0.55), rgba(0,0,0,0))",
  },
  fadeBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 242,
    backgroundImage: "linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.85))",
  },
  close: { position: "absolute", left: 16, width: 48, height: 48 },
  hud: { position: "absolute", left: 16, right: 16, gap: 4 },
  author: { height: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  authorText: { flex: 1 },
  meta: { color: "#BEC2BE", textShadowColor: "rgba(0,0,0,0.35)", textShadowRadius: 2.1 },
  dish: { flexDirection: "row", alignItems: "center", gap: 8 },
  dishName: { flex: 1 },
  actions: { height: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  actionTarget: { width: 64, height: 44, alignItems: "center", justifyContent: "center" },
  actionPill: {
    height: 32,
    borderRadius: 16,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
