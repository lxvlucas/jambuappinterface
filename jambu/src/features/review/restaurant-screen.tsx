import { router } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRestaurantPicker } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import type { Restaurant } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Enter } from "@/ui/enter";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { recentRestaurants, searchRestaurants } from "./restaurant-search";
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

/** Passo 1 da avaliação: "Onde foi essa experiência?". Escolher o restaurante leva às fotos. */
export function RestaurantScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { dispatch } = useReviewDraft();
  const picker = useRestaurantPicker();
  const [query, setQuery] = useState("");

  const searching = query.trim().length > 0;
  const recent = picker.data ? recentRestaurants(picker.data.myMeals, picker.data.userId) : [];
  const results = picker.data && searching ? searchRestaurants(picker.data.catalog, query) : [];
  const list = searching ? results : recent;

  // Escolher o restaurante abre "Foto do prato" por cima desta tela (câmera ou galeria do sistema).
  const [sourceOpen, setSourceOpen] = useState(false);
  const closeSource = useCallback(() => setSourceOpen(false), []);
  const choose = (restaurant: Restaurant) => {
    dispatch({ type: "restaurant", id: restaurant.id });
    setSourceOpen(true);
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
          {picker.isError ? (
            <AppText variant="feedBody" tone="muted" style={styles.note}>
              Não foi possível carregar os restaurantes. Feche e tente de novo.
            </AppText>
          ) : picker.data && list.length === 0 ? (
            <AppText variant="feedBody" tone="muted" style={styles.note}>
              {searching
                ? `Nenhum restaurante encontrado para “${query.trim()}”.`
                : "Você ainda não avaliou nenhum restaurante. Use a busca para encontrar o seu."}
            </AppText>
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
});
