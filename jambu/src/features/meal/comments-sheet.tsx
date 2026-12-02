import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { BackHandler, Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useKeyboardState, useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { respostasDisponiveis, useAddComment, useMeal } from "@/data/meal-queries";
import { easeDrawer } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { commentThreads, type CommentThread } from "@/domain/comment-threads";
import type { Comment } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import { CommentComposer } from "./comment-composer";
import { CommentThreadView } from "./comment-thread-view";
import { settleSheet } from "./sheet-settle";

/** Fração da tela que o sheet ocupa ao abrir (Figma: 628 de 852). */
const restFraction = 0.74;
const composerSpace = 52 + 16;
/** Quanto o fundo do campo esfuma acima dele, sobre a lista. */
const fadeHeight = 28;
const settle = { duration: 300, dampingRatio: 1 } as const;
// Funções de módulo para chamar a thread do RN a partir de worklets. Nunca `Keyboard.dismiss`
// direto no worklet: acessar a propriedade faz o worklet capturar o módulo nativo inteiro, que
// não pode ser clonado para a UI thread (o Expo Go fechava ao arrastar o sheet).
const goBack = () => router.back();
const dismissKeyboard = () => Keyboard.dismiss();

/**
 * Janela de comentários (Figma "Comentários · …"), como no Instagram: abre em 74%, arrasta para
 * tela cheia ou para fechar (com velocidade), e o campo fica sempre no rodapé visível. Tocar no
 * campo sobe o sheet para tela cheia no mesmo movimento do teclado. Sheet próprio (Reanimated +
 * gestos) porque o sheet nativo do Android não informa a posição durante o arraste.
 */
export function CommentsSheet({ mealId }: { mealId: string }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const reduced = useReducedMotion();
  const query = useMeal(mealId);
  const add = useAddComment();
  const keyboard = useReanimatedKeyboardAnimation();
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [expanded, setExpanded] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  // Altura real do rodapé (cresce com o cartão "Respondendo a…" e com o texto em várias linhas)
  // e do teclado: o fim da lista precisa rolar para acima dos dois.
  const [composerHeight, setComposerHeight] = useState<number | null>(null);
  const keyboardHeight = useKeyboardState((state) => (state.isVisible ? state.height : 0));

  // Posições do topo do sheet: tela cheia (abaixo da barra de status), 74% e fechado.
  const full = insets.top + 8;
  const rest = screen * (1 - restFraction);
  const closed = screen;
  const bottomPadding = Math.max(insets.bottom, 12);

  const top = useSharedValue(closed); // posição de repouso escolhida pelo arraste
  const listY = useSharedValue(0);
  const startTop = useSharedValue(0);
  const origin = useSharedValue(0);
  const moving = useSharedValue(false);

  // Com o teclado abrindo, o sheet vai para tela cheia no mesmo progresso (um movimento só).
  const shownTop = useDerivedValue(() => interpolate(keyboard.progress.get(), [0, 1], [top.get(), full]));

  const close = () => {
    Keyboard.dismiss();
    top.set(
      withTiming(closed, { duration: reduced ? 0 : motion.sheetClose, easing: easeDrawer }, (done) => {
        if (done) scheduleOnRN(goBack);
      }),
    );
  };

  // Entrada (motion.md): o sheet sobe 100% → 74% em 420 ms ease.drawer.
  useEffect(() => {
    top.set(reduced ? rest : withTiming(rest, { duration: motion.sheet, easing: easeDrawer }));
  }, [top, rest, reduced]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => subscription.remove();
  });

  // A lista só rola em tela cheia; em 74% o arraste move o sheet.
  useAnimatedReaction(
    () => shownTop.get() <= full + 1,
    (isFull, previous) => {
      if (isFull !== previous) scheduleOnRN(setExpanded, isFull);
    },
  );

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      listY.set(event.contentOffset.y);
    },
  });

  // Gestos estáveis entre renders (useMemo): o setExpanded re-renderiza no meio do arraste, e
  // recriar um gesto ativo derrubava o handler.
  const { list, drag } = useMemo(() => {
    const listGesture = Gesture.Native();
    const dragGesture = Gesture.Pan()
      .simultaneousWithExternalGesture(listGesture)
      .onStart(() => {
        startTop.set(top.get());
        moving.set(false);
      })
      .onUpdate((event) => {
        const atFull = startTop.get() <= full + 1;
        // Em tela cheia, o arraste só move o sheet quando a lista está no topo e o dedo desce.
        const canMove = moving.get() || !atFull || (listY.get() <= 0 && event.translationY > 0);
        if (!canMove) return;
        if (!moving.get()) {
          moving.set(true);
          origin.set(event.translationY);
          scheduleOnRN(dismissKeyboard);
        }
        const next = startTop.get() + event.translationY - origin.get();
        // Acima da tela cheia, resistência elástica em vez de parede.
        top.set(next < full ? full - (full - next) * 0.2 : next);
      })
      .onEnd((event) => {
        if (!moving.get()) return;
        moving.set(false);
        const target = settleSheet(top.get(), event.velocityY, [full, rest, closed]);
        if (target === closed) {
          top.set(
            withTiming(closed, { duration: motion.sheetClose, easing: easeDrawer }, (done) => {
              if (done) scheduleOnRN(goBack);
            }),
          );
        } else {
          top.set(withSpring(target, { ...settle, velocity: event.velocityY }));
        }
      });
    return { list: listGesture, drag: dragGesture };
  }, [full, rest, closed, top, listY, startTop, origin, moving]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: shownTop.get() - full }] }));
  // O fundo escurecido segue a posição do sheet: aparece ao abrir e some ao arrastar para fechar.
  const scrimStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shownTop.get(), [rest, closed], [1, 0], "clamp"),
  }));
  // O campo fica no rodapé visível; só desce junto quando o sheet passa abaixo de 74% (fechando).
  const composerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          Math.max(0, shownTop.get() - rest) +
          keyboard.height.get() +
          keyboard.progress.get() * (bottomPadding - 8),
      },
    ],
  }));

  // Responder já abre o teclado: o toque em "Responder" é a intenção de escrever.
  const reply = (comment: Comment) => {
    setReplyTo(comment);
    inputRef.current?.focus();
  };

  const send = async (text: string) => {
    await add.mutateAsync({ mealId, text, parentId: replyTo?.id });
    setReplyTo(null);
    Keyboard.dismiss();
  };

  const comments = query.data?.meal.comments ?? [];
  const threads: CommentThread[] = commentThreads(comments);

  return (
    <View style={styles.fill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrimStyle]}>
        <Pressable style={styles.fill} onPress={close} accessibilityRole="button" accessibilityLabel="Fechar comentários" />
      </Animated.View>
      <GestureDetector gesture={drag}>
        <Animated.View
          style={[
            styles.sheet,
            { top: full, height: screen - full, backgroundColor: colors.background },
            sheetStyle,
          ]}
        >
          <View style={styles.grabberArea}>
            <View style={[styles.grabber, { backgroundColor: colors.ink }]} />
          </View>
          <View style={styles.header}>
            <AppText variant="postSection" accessibilityRole="header" style={styles.title}>
              Comentários
            </AppText>
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Fechar comentários">
              <Icon name="close" size={48} />
            </Pressable>
          </View>
          {query.isPending ? null : threads.length === 0 ? (
            <View style={styles.empty}>
              <AppText variant="postReview" tone="muted">
                Seja o primeiro a comentar
              </AppText>
            </View>
          ) : (
            <GestureDetector gesture={list}>
              <Animated.FlatList
                data={threads}
                keyExtractor={(thread) => thread.comment.id}
                renderItem={({ item }) => <CommentThreadView thread={item} onReply={respostasDisponiveis ? reply : undefined} />}
                ItemSeparatorComponent={Separator}
                onScroll={onScroll}
                scrollEventThrottle={16}
                scrollEnabled={expanded}
                bounces={false}
                overScrollMode="never"
                keyboardDismissMode="on-drag"
                keyboardShouldPersistTaps="handled"
                // Em 74%, a parte de baixo do sheet está fora da tela: o fim da lista sobe junto.
                contentContainerStyle={{
                  paddingTop: 12,
                  paddingBottom:
                    (composerHeight ?? composerSpace + bottomPadding) + keyboardHeight + (expanded ? 0 : rest - full),
                }}
              />
            </GestureDetector>
          )}
        </Animated.View>
      </GestureDetector>
      <Animated.View
        style={[styles.composer, { paddingBottom: bottomPadding }, composerStyle]}
        onLayout={(event) => setComposerHeight(event.nativeEvent.layout.height)}
      >
        <ComposerBackdrop color={colors.background} />
        <CommentComposer
          avatarUrl={query.data?.viewerAvatarUrl ?? null}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onSend={send}
          sending={add.isPending}
          inputRef={inputRef}
        />
        {add.isError ? (
          <AppText variant="feedMeta" tone="error" style={styles.error}>
            Não deu para publicar. Confira sua internet e tente de novo.
          </AppText>
        ) : null}
      </Animated.View>
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

/**
 * Fundo do rodapé: a cor do sheet, sólida atrás do campo e esfumando acima dele. Sem isso o
 * cartão de resposta e o campo (preenchimento translúcido, sem blur no Android) ficavam por cima
 * do texto dos comentários e as duas camadas de texto se misturavam. Vai até as bordas da tela e
 * desce junto com o campo, então não custa nada por frame (não é blur).
 */
function ComposerBackdrop({ color }: { color: string }) {
  const [height, setHeight] = useState(0);
  const solidFrom = height > 0 ? fadeHeight / height : 0;
  return (
    <View
      pointerEvents="none"
      style={styles.backdrop}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
    >
      {height > 0 ? (
        <Svg width="100%" height={height}>
          <Defs>
            <LinearGradient id="composer-fade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0} />
              <Stop offset={solidFrom} stopColor={color} stopOpacity={1} />
              <Stop offset="1" stopColor={color} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={height} fill="url(#composer-fade)" />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  grabberArea: { height: 24, alignItems: "center", paddingTop: 8 },
  grabber: { width: 36, height: 4, borderRadius: 2 },
  header: { height: 48, marginHorizontal: 20, flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1 },
  separator: { height: 14 },
  empty: { alignItems: "center", paddingTop: 48 },
  composer: { position: "absolute", left: 16, right: 16, bottom: 0 },
  // O rodapé tem 16 de margem lateral: o fundo volta até as bordas e sobe o esfumado.
  backdrop: { position: "absolute", left: -16, right: -16, top: -fadeHeight, bottom: 0 },
  error: { paddingHorizontal: 14, paddingTop: 6 },
});
