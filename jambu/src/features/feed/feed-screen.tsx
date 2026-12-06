import { FlashList, type FlashListRef } from "@shopify/flash-list";
import { useEffect, useRef, useState } from "react";
import { Platform, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useApagarPost, useFeed, useToggleLike, useToggleSave, type FeedItem } from "@/data/feed-queries";
import { cssEaseOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import type { FeedTab } from "@/domain/feed";
import { useNavBarInset } from "@/ui/nav-bar";
import { useTabReselect } from "@/ui/tab-reselect";
import { PhotoViewer } from "@/features/media/photo-viewer";
import { perguntarEApagar } from "@/features/meal/apagar-post";
import { openComments } from "@/features/meal/open-comments";
import { cardContentWidth, FeedCard } from "./feed-card";
import { FeedTabs, FeedTop, feedTopHeight } from "./feed-header";
import { FeedSkeleton, StateMessage } from "./feed-states";
import { headerOffset } from "./header-offset";
import { useContentWidth } from "@/ui/shell-layout";

// A FlashList precisa ser um componente animado para receber o scroll handler em worklet.
const AnimatedFlashList = Animated.createAnimatedComponent(FlashList<FeedItem>);

// Entrada da lista na primeira carga (motion.md): opacidade + 8 px, 320 ms, ease.out.
// Anima o bloco da lista uma vez ao montar (animação CSS do Reanimated), não cada linha:
// `entering` em linha reciclada da FlashList repetiria a animação.
const listEnter = {
  animationName: {
    from: { opacity: 0, transform: [{ translateY: motion.enterDistance }] },
    to: { opacity: 1, transform: [{ translateY: 0 }] },
  },
  animationDuration: motion.enter,
  animationTimingFunction: cssEaseOut,
} as const;

const emptyCopy = {
  following: {
    icon: "people",
    title: "Você ainda não segue ninguém",
    description:
      "Siga pessoas para ver aqui o que elas estão comendo. A aba Para você mostra avaliações recentes de todo mundo.",
  },
  // Sem desenho no Figma (o feed geral vazio só acontece antes do lançamento).
  forYou: {
    icon: "people",
    title: "Ainda não há avaliações",
    description: "Quando alguém publicar uma refeição, ela aparece aqui.",
  },
} as const;

export function FeedScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const navInset = useNavBarInset();
  const width = useContentWidth();
  const [tab, setTab] = useState<FeedTab>("forYou");
  const feed = useFeed(tab);
  const like = useToggleLike();
  const save = useToggleSave();
  const apagar = useApagarPost();
  const contentWidth = cardContentWidth(width);
  const bottomSpace = navInset + 24;

  // Tocar de novo em Início, ou na aba interna que já está ativa: volta ao topo e recarrega.
  const listRef = useRef<FlashListRef<FeedItem>>(null);
  const refreshFromTop = () => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
    void feed.refetch();
  };
  useTabReselect("index", refreshFromTop);
  const selectTab = (next: FeedTab) => (next === tab ? refreshFromTop() : setTab(next));

  // Foto em tela cheia por cima do feed (o feed fica montado: a rolagem não se perde).
  const [viewer, setViewer] = useState<{ mealId: string; index: number } | null>(null);
  const viewed = viewer ? feed.data?.find((item) => item.meal.id === viewer.mealId) : undefined;

  // Cabeçalho "quick return": some ao descer, volta ao subir (headerOffset, na UI thread).
  const hidden = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      hidden.set(headerOffset(hidden.get(), y - scrollY.get(), y, feedTopHeight));
      scrollY.set(y);
    },
  });
  // No quique do iOS (y < 0) o cabeçalho desce junto com o conteúdo e revela o spinner acima.
  const headerStyle = useAnimatedStyle(() => {
    const y = scrollY.get();
    return { transform: [{ translateY: y < 0 ? -y : -hidden.get() }] };
  });
  // Trocar de aba recomeça a lista do topo (ela remonta pela key), com o cabeçalho inteiro.
  useEffect(() => {
    hidden.set(0);
    scrollY.set(0);
  }, [tab, hidden, scrollY]);

  const refresh = (
    <RefreshControl
      refreshing={feed.isRefetching}
      onRefresh={() => void feed.refetch()}
      tintColor={colors.muted}
      progressViewOffset={Platform.OS === "android" ? feedTopHeight : undefined}
    />
  );

  let body;
  if (feed.isPending) {
    body = (
      <View style={styles.underHeader}>
        <FeedSkeleton contentWidth={contentWidth} />
      </View>
    );
  } else if (feed.isError) {
    body = (
      <ScrollView
        refreshControl={refresh}
        contentContainerStyle={[styles.underHeader, { paddingBottom: bottomSpace }]}
      >
        <StateMessage
          icon="no-network"
          title="Sem conexão"
          description="Não deu para carregar o feed. Confira sua internet e tente de novo."
        />
      </ScrollView>
    );
  } else {
    body = (
      <Animated.View style={[styles.fill, reduced ? null : listEnter]}>
        <AnimatedFlashList
          key={tab}
          ref={listRef}
          data={feed.data}
          keyExtractor={(item) => item.meal.id}
          renderItem={({ item }) => (
            <FeedCard
              item={item}
              contentWidth={contentWidth}
              onLike={(id) => like.mutate(id)}
              onSave={(id) => save.mutate(id)}
              onDelete={(id) => void perguntarEApagar(id, apagar)}
              onOpenPhoto={(mealId, index) => setViewer({ mealId, index })}
            />
          )}
          ItemSeparatorComponent={Separator}
          onEndReached={() => {
            if (feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
          }}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={<StateMessage {...emptyCopy[tab]} />}
          refreshControl={refresh}
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={{ paddingTop: feedTopHeight, paddingBottom: bottomSpace }}
        />
      </Animated.View>
    );
  }

  return (
    <View style={[styles.fill, { paddingTop: insets.top, backgroundColor: colors.background }]}>
      <FeedTabs value={tab} onChange={selectTab} />
      <View style={styles.listArea}>
        {body}
        <Animated.View
          style={[styles.header, { backgroundColor: colors.background }, headerStyle]}
        >
          <FeedTop />
        </Animated.View>
      </View>
      {viewer && viewed ? (
        <PhotoViewer
          view={viewed}
          initialIndex={viewer.index}
          onClose={() => setViewer(null)}
          onComment={() => {
            setViewer(null);
            openComments(viewer.mealId);
          }}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[
          styles.fade,
          {
            backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background}E6)`,
          },
        ]}
      />
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Recorta o cabeçalho quando ele sobe: parece deslizar por baixo das abas.
  listArea: { flex: 1, overflow: "hidden" },
  header: { position: "absolute", top: 0, left: 0, right: 0, height: feedTopHeight },
  underHeader: { paddingTop: feedTopHeight },
  separator: { height: 9 },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 140 },
});
