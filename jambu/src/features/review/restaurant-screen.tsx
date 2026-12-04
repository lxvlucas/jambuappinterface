import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { SugestaoGoogle } from "@/data/api/publicar";
import { useRestaurantPicker, useRestaurantSearch, useSelecaoGoogle } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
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

// Figma "A · Começar pelo restaurante" (393 × 852). O estado "Restaurante escolhido" do Figma
// ficou de fora a pedido do Lucas: tocar já avança, sem marcar o cartão.
//
// margens de 20, fechar de 48 a 6 da status bar, conteúdo a 12 do fechar, blocos com vão de 12.
const margin = 20;

/** Um toque: aperta (escala do PressableScale) e abre a escolha da foto. Não há "selecionado". */
function RestaurantRow({ restaurant, onPress }: { restaurant: Restaurant; onPress: () => void }) {
  const { colors } = useJambuTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${restaurant.name}, ${restaurant.location}`}
      accessibilityHint="Abre a escolha das fotos"
      style={styles.row}
    >
      <View style={styles.rowText}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {restaurant.name}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
          {restaurant.location}
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

/** "Aka Sushi, Av. dos Holandeses, São Luís" → título e resto (a descrição é do Google, só para mostrar). */
function partesDaDescricao(descricao: string): { titulo: string; resto: string } {
  const virgula = descricao.indexOf(",");
  return virgula < 0
    ? { titulo: descricao, resto: "" }
    : { titulo: descricao.slice(0, virgula).trim(), resto: descricao.slice(virgula + 1).trim() };
}

/** Sugestão do Google Maps: tocar procura o lugar no Jambu ou abre o cadastro ligado a ele. */
function GoogleRow({ sugestao, loading, onPress }: { sugestao: SugestaoGoogle; loading: boolean; onPress: () => void }) {
  const { colors } = useJambuTheme();
  const { titulo, resto } = partesDaDescricao(sugestao.descricao);
  return (
    <PressableScale
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={sugestao.descricao}
      accessibilityHint="Escolhe este lugar do Google Maps"
      accessibilityState={{ busy: loading }}
      style={styles.row}
    >
      <Icon name="map-pin" size={20} color={colors.muted} />
      <View style={styles.rowText}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {titulo}
        </AppText>
        {resto ? (
          <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
            {resto}
          </AppText>
        ) : null}
      </View>
      {loading ? <ActivityIndicator size="small" color={colors.muted} /> : <Icon name="chevron-right" size={20} color={colors.muted} />}
    </PressableScale>
  );
}

/**
 * Figma 08 · A: não achou → cria o restaurante e segue com a avaliação. Aparece depois de cada busca, com ou sem
 * resultados (o lugar da pessoa pode não ser nenhum dos parecidos).
 */
function AddRestaurantRow({ termo, onPress }: { termo: string; onPress: () => void }) {
  const { colors } = useJambuTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Adicionar “${termo}”`}
      accessibilityHint="Cria o restaurante e segue com a avaliação"
      style={[styles.add, { backgroundColor: colors.surface }]}
    >
      <View style={[styles.addIcon, { backgroundColor: colors.action }]}>
        <Icon name="plus" size={20} color={colors.onAction} />
      </View>
      <View style={styles.rowText}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {`Adicionar “${termo}”`}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={2}>
          Não achou? Crie o restaurante e siga com a avaliação.
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </PressableScale>
  );
}

/** Passo 1 da avaliação: "Onde foi essa experiência?". Escolher o restaurante leva às fotos. */
export function RestaurantScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { dispatch } = useReviewDraft();
  const picker = useRestaurantPicker();
  const [query, setQuery] = useState("");

  // A busca é no servidor (2 letras ou mais); antes disso, os recentes.
  const busca = useRestaurantSearch(query);
  const searching = busca.searching;
  const list = searching ? busca.results : (picker.data?.recent ?? []);

  // Escolher o restaurante abre "Foto do prato" por cima desta tela (câmera ou galeria do sistema).
  const [sourceOpen, setSourceOpen] = useState(false);
  const closeSource = useCallback(() => setSourceOpen(false), []);
  const choose = (restaurant: Restaurant) => {
    dispatch({ type: "restaurant", id: restaurant.id });
    setSourceOpen(true);
  };

  // Sugestão do Google: já no Jambu (ou casou com o Overture) → fotos; lugar novo → "Adicionar restaurante"
  // ligado ao id do Google, com o nome que a pessoa digitou (o nome do Google não pode virar dado nosso).
  const selecao = useSelecaoGoogle();
  const [escolhendo, setEscolhendo] = useState<string | null>(null);
  const [erroGoogle, setErroGoogle] = useState(false);
  const chooseGoogle = (sugestao: SugestaoGoogle) => {
    if (selecao.isPending) return;
    const termo = query.trim();
    setErroGoogle(false);
    setEscolhendo(sugestao.googlePlaceId);
    selecao.mutate(
      { googlePlaceId: sugestao.googlePlaceId, tokenSessao: busca.tokenSessao, textoBusca: termo },
      {
        onSuccess: (resultado) => {
          if (resultado.tipo === "pronto") choose(resultado.restaurant);
          else
            router.push({
              pathname: "/review/new-restaurant",
              params: { nome: termo, googlePlaceId: sugestao.googlePlaceId, tokenSessao: busca.tokenSessao },
            });
        },
        onError: () => setErroGoogle(true),
        onSettled: () => setEscolhendo(null),
      },
    );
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
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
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
        <Enter index={4} style={styles.list}>
          <AppText variant="reviewSection">{searching ? "Resultados" : "Restaurantes recentes"}</AppText>
          {/* Lista curta e limitada (até 5 recentes ou 20 resultados): .map basta, sem virtualizar. */}
          {list.map((restaurant) => (
            <RestaurantRow
              key={restaurant.id}
              restaurant={restaurant}
              onPress={() => choose(restaurant)}
            />
          ))}
          {picker.isError || busca.isError ? (
            <AppText variant="feedBody" tone="muted" style={styles.note}>
              Não foi possível carregar os restaurantes. Feche e tente de novo.
            </AppText>
          ) : (searching ? busca.settled : picker.data) && list.length === 0 ? (
            <AppText variant="feedBody" tone="muted" style={styles.note}>
              {searching
                ? `Nenhum restaurante encontrado para “${query.trim()}”.`
                : "Você ainda não avaliou nenhum restaurante. Use a busca para encontrar o seu."}
            </AppText>
          ) : null}
          {searching && busca.podeVerMais ? (
            <PressableScale
              onPress={busca.verMais}
              accessibilityRole="button"
              accessibilityLabel="Ver mais no Google Maps"
              style={styles.more}
            >
              <AppText variant="reviewAction" tone="action">
                Ver mais no Google Maps
              </AppText>
            </PressableScale>
          ) : null}
          {searching && busca.ampliando ? <ActivityIndicator style={styles.note} color={colors.muted} /> : null}
          {searching && busca.google.length > 0 ? (
            <>
              <AppText variant="reviewSection" style={styles.googleTitle}>
                Do Google Maps
              </AppText>
              {busca.google.map((sugestao) => (
                <GoogleRow
                  key={sugestao.googlePlaceId}
                  sugestao={sugestao}
                  loading={escolhendo === sugestao.googlePlaceId}
                  onPress={() => chooseGoogle(sugestao)}
                />
              ))}
              {busca.atribuicaoGoogle ? (
                <AppText variant="reviewTiny" tone="muted">
                  {busca.atribuicaoGoogle}
                </AppText>
              ) : null}
              {erroGoogle ? (
                <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite">
                  Não foi possível abrir esse lugar. Tente de novo.
                </AppText>
              ) : null}
            </>
          ) : null}
          {searching && busca.settled ? (
            <AddRestaurantRow
              termo={query.trim()}
              onPress={() => router.push({ pathname: "/review/new-restaurant", params: { nome: query.trim() } })}
            />
          ) : null}
        </Enter>
      </ScrollView>
      <PhotoSourceSheet visible={sourceOpen} onClose={closeSource} onLeave={closeSource} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: margin, paddingTop: 12, gap: 12 },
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
  list: { gap: 4 },
  row: { height: 64, flexDirection: "row", alignItems: "center", gap: 20 },
  rowText: { flex: 1, gap: 2 },
  note: { paddingVertical: 12 },
  more: { minHeight: 48, justifyContent: "center" },
  googleTitle: { marginTop: 12 },
  add: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, marginTop: 8 },
  addIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
