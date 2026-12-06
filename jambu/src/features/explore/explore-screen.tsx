import { FlashList } from "@shopify/flash-list";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RestaurantRow } from "@/data/eatlist-queries";
import { useExplore, useExploreSearch, type ExploreHome, type ExploreSearch } from "@/data/explore-queries";
import { useJambuTheme } from "@/design/theme";
import type { Meal, Person } from "@/domain/jambu";
import { StateMessage } from "@/features/feed/feed-states";
import { MealTile } from "@/features/meal-grid/meal-tile";
import { PersonRow, RestaurantListRow } from "@/features/meal-grid/rows";
import { AppText } from "@/ui/app-text";
import { Chips } from "@/ui/chips";
import { Enter } from "@/ui/enter";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { useNavBarInset } from "@/ui/nav-bar";
import { pushOnce } from "@/ui/navigate";
import { usePullRefresh } from "@/ui/pull-refresh";
import { useContentWidth } from "@/ui/shell-layout";

type Kind = "all" | "dishes" | "restaurants" | "people";
const kinds: { value: Kind; label: string }[] = [
  { value: "all", label: "Tudo" },
  { value: "dishes", label: "Pratos" },
  { value: "restaurants", label: "Restaurantes" },
  { value: "people", label: "Pessoas" },
];

// Figma "Explorar · iOS · padrão": margens de 16, grade de 2 colunas com vão de 6.
const margin = 16;
const gap = 6;

type Item =
  | { type: "header"; key: string; title: string; trailing?: string }
  | { type: "tiles"; key: string; meals: Meal[] }
  | { type: "restaurant"; key: string; row: RestaurantRow }
  | { type: "person"; key: string; person: Person }
  | { type: "empty"; key: string; title: string; description: string };

const pairs = (meals: readonly Meal[], prefix: string): Item[] => {
  const rows: Item[] = [];
  for (let i = 0; i < meals.length; i += 2) {
    rows.push({ type: "tiles", key: `${prefix}-${meals[i]!.id}`, meals: meals.slice(i, i + 2) });
  }
  return rows;
};

/** Monta a lista da tela: o início (sem busca) ou os resultados por tipo (com busca), já ordenados pela API. */
function buildItems(query: string, kind: Kind, home: ExploreHome, found: ExploreSearch | null): Item[] {
  if (!found) {
    if (kind === "restaurants") {
      return [
        { type: "header", key: "h-r", title: "Restaurantes em alta" },
        ...home.restaurants.map((row) => ({ type: "restaurant" as const, key: `r-${row.restaurant.id}`, row })),
      ];
    }
    if (kind === "people") {
      return [
        { type: "header", key: "h-p", title: "Pessoas para seguir" },
        ...home.people.map((person) => ({ type: "person" as const, key: `p-${person.id}`, person })),
      ];
    }
    // A região vem da localização aproximada (ou dos meus posts); sem ela, São Luís.
    return [
      { type: "header", key: "h-t", title: `Em alta em ${home.region ?? "São Luís"}`, trailing: "Esta semana" },
      ...pairs(home.trending, "t"),
    ];
  }

  const items: Item[] = [];
  if ((kind === "all" || kind === "dishes") && found.dishes.length) {
    items.push({ type: "header", key: "h-d", title: "Pratos" }, ...pairs(found.dishes, "d"));
  }
  if ((kind === "all" || kind === "restaurants") && found.restaurants.length) {
    items.push(
      { type: "header", key: "h-rs", title: "Restaurantes" },
      ...found.restaurants.map((row) => ({ type: "restaurant" as const, key: `rs-${row.restaurant.id}`, row })),
    );
  }
  if ((kind === "all" || kind === "people") && found.people.length) {
    items.push({ type: "header", key: "h-ps", title: "Pessoas" }, ...found.people.map((person) => ({ type: "person" as const, key: `ps-${person.id}`, person })));
  }
  if (!items.length) {
    items.push({
      type: "empty",
      key: "empty",
      title: `Nada encontrado para “${query.trim()}”`,
      description: "Tente o nome de um prato, de um restaurante ou de uma pessoa.",
    });
  }
  return items;
}

/** Explorar: busca de pratos, restaurantes e pessoas; sem busca, o que está em alta. */
export function ExploreScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const navInset = useNavBarInset();
  const width = useContentWidth();
  const query = useExplore();
  const [text, setText] = useState("");
  // A busca é no servidor (2 letras ou mais); antes disso, o início.
  const busca = useExploreSearch(text);
  const [kind, setKind] = useState<Kind>("all");
  const refresh = usePullRefresh(query.refetch);
  const tileWidth = (width - margin * 2 - gap) / 2;
  const open = (id: string) => pushOnce({ pathname: "/meal/[id]", params: { id, from: "Explorar" } });

  // Buscando sem resposta ainda (1ª busca): carregando; com resposta antiga, ela fica até a nova chegar.
  const searchPending = busca.searching && !busca.data && !busca.isError;
  const items = query.data && !searchPending ? buildItems(text, kind, query.data, busca.searching ? (busca.data ?? null) : null) : [];

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Enter index={0}>
          <AppText variant="restaurantTitle" accessibilityRole="header">
            Explorar
          </AppText>
        </Enter>
        <Enter index={1}>
          <GlassSurface variant="frost" interactive={false} style={styles.search}>
            <Icon name="search-small" size={20} color={colors.muted} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Buscar pratos, restaurantes ou pessoas"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Buscar pratos, restaurantes ou pessoas"
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              clearButtonMode="while-editing"
              style={[styles.searchInput, { color: colors.ink }]}
            />
          </GlassSurface>
        </Enter>
        <Enter index={2}>
          <Chips options={kinds} value={kind} onChange={setKind} />
        </Enter>
      </View>

      {query.isPending || searchPending ? (
        <ActivityIndicator color={colors.muted} style={styles.loading} />
      ) : query.isError || busca.isError ? (
        <StateMessage icon="no-network" title="Não foi possível carregar" description="Confira a conexão e tente de novo." />
      ) : (
        <FlashList
          data={items}
          keyExtractor={(item) => item.key}
          getItemType={(item) => item.type}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={refresh}
          contentContainerStyle={{ paddingHorizontal: margin, paddingBottom: navInset + 24 }}
          renderItem={({ item }) => {
            switch (item.type) {
              case "header":
                return (
                  <View style={styles.sectionHead}>
                    <AppText variant="postSection" accessibilityRole="header">{item.title}</AppText>
                    {item.trailing ? (
                      <AppText variant="reviewItemMeta" tone="muted">
                        {item.trailing}
                      </AppText>
                    ) : null}
                  </View>
                );
              case "tiles":
                return (
                  <View style={styles.tileRow}>
                    {item.meals.map((meal) => (
                      <MealTile key={meal.id} meal={meal} width={tileWidth} caption="restaurant" onPress={open} />
                    ))}
                  </View>
                );
              case "restaurant":
                return <RestaurantListRow row={item.row} />;
              case "person":
                return <PersonRow person={item.person} />;
              case "empty":
                return <StateMessage icon="search" title={item.title} description={item.description} />;
            }
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { paddingHorizontal: margin, gap: 12, paddingBottom: 8 },
  search: { height: 48, borderRadius: 24, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16, paddingRight: 12 },
  searchInput: { flex: 1, height: "100%", fontFamily: "Figtree", fontSize: 16, paddingVertical: 0 },
  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingTop: 12, paddingBottom: 10 },
  tileRow: { flexDirection: "row", gap, marginBottom: gap },
  loading: { marginTop: 80 },
});
