import * as Haptics from "expo-haptics";
import { router, usePathname } from "expo-router";
import { TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, GestureStateManager, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useHasUnreadNotifications } from "@/data/notification-queries";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "./app-text";
import { GlassSurface } from "./glass/glass-surface";
import { Icon, type IconName } from "./icon";
import { navBarLayout, reviewSlot, slotCenter, slotCount, tabAt } from "./nav-bar-geometry";
import { emitTabReselect } from "./tab-reselect";
import { pushOnce } from "./navigate";
import { shellLayout } from "./shell-layout";

const sideMargin = 8;
// Android: a navbar fica um pouco acima da barra de gestos (ajuste do Lucas no S24; mude aqui).
const androidLift = Platform.OS === "android" ? 10 : 0;
const longPressMs = 250;
const desktopBottomGap = 24;
const liftScale = 1.3; // passa da altura da navbar (pílula 52 × 1,3 ≈ 68 > 56)
// Figma: "Seleção desliza 240 ms com spring (sem bounce)". O soltar usa a velocidade do dedo.
const slide = { duration: 240, dampingRatio: 1 } as const;
const settle = { duration: 300, dampingRatio: 1 } as const;

/**
 * Espaço que o conteúdo rolável precisa reservar embaixo para não ficar atrás da navbar.
 * No iOS a barra é a NativeTabs, que não informa a altura: 56 + área segura cobre a barra
 * flutuante do iOS 26 (≈ 49 + área segura). Estimativa — conferir no aparelho.
 */
export function useNavBarInset() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // No PC não há navbar embaixo (a navegação fica na coluna da esquerda).
  if (shellLayout(width, Platform.OS).desktop) return insets.bottom + desktopBottomGap;
  return navBarLayout(width, Platform.OS).height + insets.bottom + androidLift;
}

type TabName = "index" | "explore" | "eatlist" | "profile";
type Slot = { name: TabName; label: string; icon: IconName; path: "/" | "/explore" | "/eatlist" | "/profile" };

const slots: (Slot | "review")[] = [
  { name: "index", label: "Início", icon: "home", path: "/" },
  { name: "explore", label: "Explorar", icon: "search", path: "/explore" },
  "review",
  { name: "eatlist", label: "Eatlist", icon: "cloche", path: "/eatlist" },
  { name: "profile", label: "Perfil", icon: "user", path: "/profile" },
];

// `ref` fica de fora: o tipo da lib (RefAttributes<View>) não bate com o View do RN 0.88,
// e o botão não precisa de ref — o TabTrigger só usa as props de toque.
type TabButtonProps = Omit<TabTriggerSlotProps, "ref"> & {
  slot: Slot;
  badge: boolean;
  /** Durante o arraste da pílula, a aba sob ela aparece ativa (null fora do arraste). */
  hovered: boolean | null;
  itemWidth: number;
};

function TabButton({ slot, badge, hovered, itemWidth, isFocused, onPress, ...props }: TabButtonProps) {
  const { colors } = useJambuTheme();
  const active = hovered ?? isFocused ?? false;
  return (
    <Pressable
      {...props}
      onPress={(event) => {
        if (isFocused) emitTabReselect(slot.name);
        onPress?.(event);
      }}
      accessibilityRole="tab"
      accessibilityLabel={badge ? `${slot.label}, há notificações novas` : slot.label}
      accessibilityState={{ selected: isFocused }}
      style={[styles.item, { width: itemWidth }]}
    >
      <View style={styles.iconBox}>
        <Icon name={slot.icon} size={23} color={active ? colors.ink : colors.muted} />
        {badge ? <View style={[styles.badge, { backgroundColor: colors.notification }]} /> : null}
      </View>
      <AppText
        variant="feedMeta"
        tone={active ? "ink" : "muted"}
        style={[styles.label, active && styles.labelActive]}
        maxFontSizeMultiplier={1.2}
      >
        {slot.label}
      </AppText>
    </Pressable>
  );
}

function ReviewButton({ itemWidth }: { itemWidth: number }) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Avaliar uma refeição"
      onPress={() => pushOnce("/review")}
      style={[styles.item, { width: itemWidth }]}
    >
      <View style={[styles.review, { borderColor: colors.action }]}>
        <Icon name="plus" size={22} color={colors.action} />
      </View>
      <AppText variant="feedMeta" tone="muted" style={styles.label} maxFontSizeMultiplier={1.2}>
        Avaliar
      </AppText>
    </Pressable>
  );
}

const pickup = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
const tick = () => void Haptics.selectionAsync();

/**
 * Navbar flutuante. Toque troca de aba; segurar a pílula (250 ms) a levanta e deixa arrastar
 * até outra aba — ao soltar, ela encaixa e navega. O Avaliar não é aba: o arraste passa por ele.
 */
export function NavBar() {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  // A navbar acompanha a largura da tela (Figma: 376 no iPhone, 344 em Android de 360 dp).
  const layout = navBarLayout(screenWidth, Platform.OS);
  // Pílula em repouso: centrada no slot 0. `x` é o quanto ela andou a partir dali.
  const pillRestLeft = slotCenter(0, layout) - layout.pillWidth / 2;
  const pillMaxX = slotCenter(slotCount - 1, layout) - slotCenter(0, layout);
  const pathname = usePathname();
  const unread = useHasUnreadNotifications();
  const reduced = useReducedMotion();
  // O caminho é global: com o post ou os comentários abertos por cima, ele não é de nenhuma aba.
  // A pílula fica na última aba (a navbar continua visível por baixo na transição e sob o sheet).
  const routeTab = slots.findIndex((slot) => slot !== "review" && slot.path === pathname);
  const [lastTab, setLastTab] = useState(Math.max(routeTab, 0));
  // Padrão do React para guardar um valor do render anterior: ajuste no render, com condição.
  if (routeTab >= 0 && routeTab !== lastTab) setLastTab(routeTab);
  const active = routeTab >= 0 ? routeTab : lastTab;
  const [hovered, setHovered] = useState<number | null>(null);

  const x = useSharedValue(active * layout.itemWidth);
  const scale = useSharedValue(1);
  const grab = useSharedValue(0); // distância do dedo ao centro da pílula, para ela não pular
  const hoverSlot = useSharedValue(-1);
  // Para onde a pílula já está indo: evita reiniciar o spring quando a rota troca depois do soltar.
  const destination = useSharedValue(active);

  useEffect(() => {
    if (destination.get() === active) return;
    destination.set(active);
    const target = active * layout.itemWidth;
    x.set(reduced ? target : withSpring(target, slide));
  }, [active, reduced, destination, x, layout.itemWidth]);

  const commit = (slot: number) => {
    setHovered(null);
    const target = slots[slot];
    if (target && target !== "review" && slot !== active) router.navigate(target.path);
  };

  const pan = usePanGesture({
    activateAfterLongPress: longPressMs,
    onTouchesDown: (event) => {
      "worklet";
      const touch = event.allTouches[0];
      const left = pillRestLeft + x.get();
      const onPill = touch !== undefined && touch.x >= left && touch.x <= left + layout.pillWidth;
      if (destination.get() < 0 || !onPill) GestureStateManager.fail(event.handlerTag);
    },
    onActivate: (event) => {
      "worklet";
      grab.set(event.x - (slotCenter(0, layout) + x.get()));
      hoverSlot.set(tabAt(event.x - grab.get(), layout));
      if (!reduced) scale.set(withSpring(liftScale, settle));
      scheduleOnRN(pickup);
    },
    onUpdate: (event) => {
      "worklet";
      const center = event.x - grab.get();
      x.set(Math.min(pillMaxX, Math.max(0, center - slotCenter(0, layout))));
      hoverSlot.set(tabAt(slotCenter(0, layout) + x.get(), layout));
    },
    onDeactivate: (event) => {
      "worklet";
      const slot = tabAt(slotCenter(0, layout) + x.get(), layout);
      destination.set(slot);
      const target = slot * layout.itemWidth;
      x.set(reduced ? target : withSpring(target, { ...settle, velocity: event.velocityX }));
      scale.set(reduced ? 1 : withSpring(1, settle));
      hoverSlot.set(-1);
      scheduleOnRN(commit, slot);
    },
  });

  // Tique de seleção quando a pílula cruza para outra aba (no limiar, nunca por frame).
  useAnimatedReaction(
    () => hoverSlot.get(),
    (current, previous) => {
      if (current < 0 || current === previous) return;
      scheduleOnRN(setHovered, current);
      if (previous !== null && previous >= 0) scheduleOnRN(tick);
    },
  );

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { scale: scale.get() }],
  }));

  return (
    <View pointerEvents="box-none" style={[styles.dock, { bottom: insets.bottom + androidLift }]}>
      <GestureDetector gesture={pan}>
        <View style={[styles.bar, { height: layout.height, paddingHorizontal: layout.padding }]}>
          {/* O vidro é o fundo, não o pai: assim a pílula levantada pode passar da navbar sem ser recortada. */}
          <GlassSurface variant="bar" style={[styles.glass, { borderRadius: layout.height / 2 }]} />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.pill,
              {
                left: pillRestLeft,
                top: (layout.height - layout.pillHeight) / 2,
                width: layout.pillWidth,
                height: layout.pillHeight,
              },
              pillStyle,
            ]}
          >
            <GlassSurface variant="selection" style={[styles.pillSurface, { borderRadius: layout.pillHeight / 2 }]} />
          </Animated.View>
          {slots.map((slot, index) =>
            slot === "review" ? (
              <ReviewButton key="review" itemWidth={layout.itemWidth} />
            ) : (
              <TabTrigger key={slot.name} name={slot.name} asChild>
                <TabButton
                  slot={slot}
                  badge={slot.name === "index" && unread}
                  hovered={hovered === null ? null : hovered === index}
                  itemWidth={layout.itemWidth}
                />
              </TabTrigger>
            ),
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

// Garante que o slot do Avaliar continua no meio, como o tabAt espera.
if (slots[reviewSlot] !== "review") throw new Error("Navbar: o Avaliar deve ficar no slot do meio.");

const styles = StyleSheet.create({
  dock: { position: "absolute", left: sideMargin, right: sideMargin, alignItems: "center" },
  bar: { flexDirection: "row", alignItems: "center" },
  glass: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  item: { height: 48, alignItems: "center", justifyContent: "center" },
  iconBox: { width: 48, height: 28, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", left: 30, top: 1, width: 9, height: 9, borderRadius: 4.5 },
  label: { fontSize: 11, lineHeight: 16 },
  labelActive: { fontWeight: "600" },
  review: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { position: "absolute" },
  pillSurface: { flex: 1 },
});
