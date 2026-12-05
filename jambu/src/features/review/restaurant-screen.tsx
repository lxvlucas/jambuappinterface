import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePertoDeMim, useRestaurantPicker, useRestaurantSearch, useSelecaoGoogle } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget, space } from "@/design/tokens";
import type { Restaurant } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Enter } from "@/ui/enter";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { useReviewDraft } from "./review-draft-context";
import { ReviewGlow } from "./review-glow";
import { ReviewHeader } from "./review-header";
import { AddRestaurantRow } from "./restaurant-search/add-restaurant-row";
import { GoogleRow } from "./restaurant-search/google-row";
import { NearbyLoadingRow, NearbyRow } from "./restaurant-search/nearby-row";
import { RestaurantRow } from "./restaurant-search/restaurant-row";
import { linhasDaTela, type LinhaTela } from "./restaurant-search/restaurant-search-state";

// Figma "A · Começar pelo restaurante" (393 × 852). O estado "Restaurante escolhido" do Figma
// ficou de fora a pedido do Lucas: tocar já avança, sem marcar o cartão.
//
// margens de 20, fechar de 48 a 6 da status bar, conteúdo a 12 do fechar, blocos com vão de 12.
const margin = 20;

/** Passo 1 da avaliação: "Onde foi essa experiência?". Escolher o restaurante leva às fotos. */
export function RestaurantScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { dispatch } = useReviewDraft();
  const picker = useRestaurantPicker();
  const perto = usePertoDeMim();
  const [query, setQuery] = useState("");
  const termo = query.trim();

  // A busca é no servidor (2 letras ou mais); antes disso, "Você está aqui?" e os recentes.
  const busca = useRestaurantSearch(query);
  const linhas = linhasDaTela({
    termo,
    busca,
    perto,
    recentes: picker.data?.recent ?? null,
    recentesErro: picker.isError,
  });

  // Escolher o restaurante abre "Foto do prato" por cima desta tela (câmera ou galeria do sistema).
  const [sourceOpen, setSourceOpen] = useState(false);
  const closeSource = useCallback(() => setSourceOpen(false), []);
  const choose = (restaurant: Restaurant) => {
    dispatch({ type: "restaurant", id: restaurant.id });
    setSourceOpen(true);
  };

  // Lugar do Google: já no Jambu (ou casou com o Overture) → fotos; lugar novo → "Adicionar restaurante"
  // ligado ao id do Google, com o nome que a pessoa digitou (o nome do Google não pode virar dado nosso).
  const selecao = useSelecaoGoogle();
  const [escolhendo, setEscolhendo] = useState<string | null>(null);
  // O lugar do Google que falhou ao abrir: o aviso aparece embaixo dele.
  const [erroGoogle, setErroGoogle] = useState<string | null>(null);
  // `endereco` da sugestão só é exibido no formulário (Figma B3); nunca vai de volta para a API.
  const chooseGoogle = (googlePlaceId: string, endereco: string | null) => {
    if (selecao.isPending) return;
    setErroGoogle(null);
    setEscolhendo(googlePlaceId);
    selecao.mutate(
      { googlePlaceId, tokenSessao: busca.tokenSessao, textoBusca: termo },
      {
        onSuccess: (resultado) => {
          if (resultado.tipo === "pronto") choose(resultado.restaurant);
          else
            router.push({
              pathname: "/review/new-restaurant",
              params: { nome: termo, googlePlaceId, tokenSessao: busca.tokenSessao, endereco: endereco ?? "" },
            });
        },
        onError: () => setErroGoogle(googlePlaceId),
        onSettled: () => setEscolhendo(null),
      },
    );
  };

  const renderLinha = ({ item }: { item: LinhaTela }) => {
    switch (item.tipo) {
      case "titulo":
        return (
          <AppText variant="reviewSection" accessibilityRole="header" style={styles.title}>
            {item.texto}
          </AppText>
        );
      case "pedirPerto":
        return <NearbyRow onPress={perto.pedir} />;
      case "carregando":
        return <NearbyLoadingRow />;
      case "restaurante":
        return (
          <RestaurantRow
            nome={item.restaurant.name}
            endereco={item.endereco}
            nota={item.nota}
            avaliacoes={item.avaliacoes}
            onPress={() => choose(item.restaurant)}
          />
        );
      case "google":
        return (
          <GoogleRow
            nome={item.nome}
            endereco={item.endereco}
            loading={escolhendo === item.googlePlaceId}
            erro={erroGoogle === item.googlePlaceId}
            onPress={() => chooseGoogle(item.googlePlaceId, item.endereco)}
          />
        );
      case "atribuicao":
        return (
          <AppText variant="reviewTiny" tone="muted">
            {item.texto}
          </AppText>
        );
      case "buscarNoGoogle":
        return (
          <PressableScale
            onPress={busca.buscarNoGoogle}
            disabled={item.carregando}
            accessibilityRole="button"
            accessibilityLabel="Não achou? Buscar no Google Maps"
            accessibilityState={{ busy: item.carregando }}
            style={styles.more}
          >
            <AppText variant="reviewAction" tone="action">
              Não achou? Buscar no Google Maps
            </AppText>
            {item.carregando ? <ActivityIndicator size="small" color={colors.muted} /> : null}
          </PressableScale>
        );
      case "aviso":
        return (
          <AppText variant="feedBody" tone="muted" accessibilityLiveRegion="polite" style={styles.note}>
            {item.texto}
          </AppText>
        );
      case "adicionar":
        return (
          <AddRestaurantRow
            termo={item.termo}
            destaque={item.destaque}
            onPress={() => router.push({ pathname: "/review/new-restaurant", params: { nome: item.termo } })}
          />
        );
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ReviewGlow />
      <Enter index={0}>
        <ReviewHeader
          title="Nova avaliação"
          titleVariant="reviewStep"
          closeLabel="Fechar avaliação"
          onClose={() => router.back()}
        />
      </Enter>
      <FlatList
        data={linhas}
        keyExtractor={(linha) => linha.key}
        renderItem={renderLinha}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Enter index={1} style={styles.intro}>
              <AppText variant="reviewTitle" accessibilityRole="header">
                Onde foi essa experiência?
              </AppText>
              <AppText variant="postReview" tone="muted">
                Escolha o restaurante antes de adicionar as fotos dos seus pratos.
              </AppText>
            </Enter>
            <Enter index={2}>
              <GlassSurface variant="frost" interactive={false} style={styles.search}>
                <Icon name="search-small" size={20} color={colors.ink} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Buscar restaurante"
                  placeholderTextColor={colors.muted}
                  accessibilityLabel="Buscar restaurante"
                  autoCorrect={false}
                  autoCapitalize="none"
                  returnKeyType="search"
                  clearButtonMode="while-editing"
                  style={[styles.searchInput, { color: colors.ink }]}
                />
              </GlassSurface>
            </Enter>
            <Enter index={3} style={styles.area}>
              <Icon name="location" size={16} color={colors.action} />
              <AppText variant="reviewLabel" tone="muted">
                {picker.data?.area ?? " "}
              </AppText>
            </Enter>
          </View>
        }
      />
      <PhotoSourceSheet visible={sourceOpen} onClose={closeSource} onLeave={closeSource} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: margin, paddingTop: space[12], gap: space[4] },
  header: { gap: space[12], paddingBottom: space[8] },
  intro: { gap: 6 },
  search: {
    height: 52,
    borderRadius: 26,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 16,
    paddingRight: 12,
  },
  // Mesmo estilo do texto de ajuda do Figma (Figtree 600, 16/23).
  searchInput: { flex: 1, height: "100%", fontFamily: "Figtree", fontWeight: "600", fontSize: 16, paddingVertical: 0 },
  area: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { marginTop: space[12] },
  note: { paddingVertical: space[12] },
  more: { minHeight: minTarget, flexDirection: "row", alignItems: "center", gap: space[8] },
});
