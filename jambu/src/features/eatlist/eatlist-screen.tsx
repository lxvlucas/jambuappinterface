import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEatlist, type ListRow } from "@/data/eatlist-queries";
import { useJambuTheme } from "@/design/theme";
import { listSummary } from "@/domain/explore";
import { StateMessage } from "@/features/feed/feed-states";
import { MealGrid } from "@/features/meal-grid/meal-grid";
import { RestaurantListRow } from "@/features/meal-grid/rows";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { useNavBarInset } from "@/ui/nav-bar";
import { pushOnce } from "@/ui/navigate";
import { usePullRefresh } from "@/ui/pull-refresh";
import { TabBar } from "@/ui/tab-bar";
import { CreateListSheet } from "./create-list-sheet";
import { ListCoverView } from "./list-cover-view";

type Tab = "lists" | "meals" | "restaurants";
const tabs: { value: Tab; label: string }[] = [
  { value: "lists", label: "Listas" },
  // Em português, meal é "post" (regra do Lucas); o Figma ainda diz "Meals".
  { value: "meals", label: "Posts" },
  { value: "restaurants", label: "Restaurantes" },
];
const margin = 16;

function ListRowView({ row }: { row: ListRow }) {
  const { colors } = useJambuTheme();
  const summary = listSummary(row.mealCount, row.restaurantCount);
  return (
    <Pressable
      onPress={() => pushOnce({ pathname: "/list/[id]", params: { id: row.collection.id } })}
      accessibilityRole="link"
      accessibilityLabel={`${row.collection.title}, ${summary}`}
      style={({ pressed }) => [styles.listRow, pressed && { opacity: 0.7 }]}
    >
      <ListCoverView cover={row.cover} size={64} radius={12} />
      <View style={styles.listText}>
        <AppText variant="reviewItem" numberOfLines={1}>
          {row.collection.title}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
          {summary}
        </AppText>
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted} />
    </Pressable>
  );
}

/** Figma "Eatlist · Listas vazia". */
function EmptyLists({ onCreate }: { onCreate: () => void }) {
  return (
    <View style={styles.empty}>
      <StateMessage
        icon="cloche"
        title="Nenhuma lista ainda"
        description="Junte posts e restaurantes em listas, como “Pra levar visita” ou “Quero voltar”."
      />
      <Button label="Criar lista" size="small" onPress={onCreate} style={styles.emptyButton} />
    </View>
  );
}

/** Eatlist: listas, meals salvas e restaurantes salvos (Figma "Eatlist · iOS"). */
export function EatlistScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const navInset = useNavBarInset();
  const query = useEatlist();
  const [tab, setTab] = useState<Tab>("lists");
  const [creating, setCreating] = useState(false);
  const refresh = usePullRefresh(query.refetch);
  const data = query.data;
  const bottom = navInset + 24;

  let content;
  if (query.isPending) content = <ActivityIndicator color={colors.muted} style={styles.loading} />;
  else if (query.isError || !data)
    content = <StateMessage icon="no-network" title="Não foi possível carregar" description="Confira a conexão e tente de novo." />;
  else if (tab === "lists")
    content = (
      <FlatList
        data={data.lists}
        keyExtractor={(row) => row.collection.id}
        renderItem={({ item }) => <ListRowView row={item} />}
        ListEmptyComponent={<EmptyLists onCreate={() => setCreating(true)} />}
        refreshControl={refresh}
        contentContainerStyle={{ paddingHorizontal: margin, paddingTop: 8, paddingBottom: bottom }}
      />
    );
  else if (tab === "meals")
    content = (
      <MealGrid
        meals={data.meals}
        caption="restaurant"
        backLabel="Eatlist"
        bottomInset={bottom}
        refreshControl={refresh}
        header={<View style={styles.gridTop} />}
        empty={<StateMessage icon="bookmark" title="Nada salvo ainda" description="Toque no marcador de um post para guardar ele aqui." />}
      />
    );
  else
    content = (
      <FlatList
        data={data.restaurants}
        keyExtractor={(row) => row.restaurant.id}
        renderItem={({ item }) => <RestaurantListRow row={item} />}
        refreshControl={refresh}
        ListEmptyComponent={
          <StateMessage icon="map-pin" title="Nenhum restaurante salvo" description="Na página de um restaurante, toque em Salvar na Eatlist." />
        }
        contentContainerStyle={{ paddingHorizontal: margin, paddingTop: 8, paddingBottom: bottom }}
      />
    );

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Enter index={0} style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <AppText variant="restaurantTitle" accessibilityRole="header" style={styles.title}>
          Eatlist
        </AppText>
        <Pressable onPress={() => setCreating(true)} accessibilityRole="button" accessibilityLabel="Criar lista" style={styles.plus}>
          <Icon name="plus-large" size={24} color={colors.ink} />
        </Pressable>
      </Enter>
      <Enter index={1}>
        <TabBar tabs={tabs} value={tab} onChange={setTab} inset={margin} />
      </Enter>
      <View style={styles.flex}>{content}</View>
      <CreateListSheet visible={creating} onClose={() => setCreating(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", paddingLeft: margin, paddingRight: 8, paddingBottom: 8 },
  title: { flex: 1 },
  plus: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  listRow: { minHeight: 84, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  listText: { flex: 1, gap: 2 },
  empty: { alignItems: "center" },
  emptyButton: { marginTop: -8, alignSelf: "center", minWidth: 160 },
  gridTop: { height: 12 },
  loading: { marginTop: 80 },
});
