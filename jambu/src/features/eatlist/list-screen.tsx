import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useList, type ListDetail } from "@/data/eatlist-queries";
import { useJambuTheme } from "@/design/theme";
import { listSummary } from "@/domain/explore";
import { StateMessage } from "@/features/feed/feed-states";
import { MealGrid } from "@/features/meal-grid/meal-grid";
import { RestaurantListRow } from "@/features/meal-grid/rows";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { usePullRefresh } from "@/ui/pull-refresh";
import { AddToListSheet } from "./add-to-list-sheet";

function ListHeader({ detail }: { detail: ListDetail }) {
  const { collection } = detail;
  return (
    <View style={styles.header}>
      <Enter index={1} style={styles.titleBlock}>
        <AppText variant="restaurantTitle" accessibilityRole="header" numberOfLines={2}>
          {collection.title}
        </AppText>
        <AppText variant="reviewItemMeta" tone="muted">
          {detail.mine ? "Sua lista" : `Lista de ${collection.owner.username}`} · {listSummary(detail.meals.length, detail.restaurants.length)}
        </AppText>
        {collection.description ? <AppText variant="feedBody">{collection.description}</AppText> : null}
      </Enter>
      {detail.restaurants.length ? (
        <Enter index={2} style={styles.section}>
          <AppText variant="postSection" accessibilityRole="header">Restaurantes</AppText>
          {detail.restaurants.map((row) => (
            <RestaurantListRow key={row.restaurant.id} row={row} />
          ))}
        </Enter>
      ) : null}
      {detail.meals.length ? (
        <Enter index={3}>
          <AppText variant="postSection" accessibilityRole="header">Posts</AppText>
        </Enter>
      ) : null}
    </View>
  );
}

/** Tela de uma lista da Eatlist: restaurantes em linhas e posts em grade. Sem quadro no Figma. */
export function ListScreen({ id }: { id: string }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const query = useList(id);
  const detail = query.data;
  const refresh = usePullRefresh(query.refetch);
  const [adding, setAdding] = useState(false);
  const mine = detail?.mine ?? false;

  const top = (
    <Enter index={0} style={[styles.top, { paddingTop: insets.top + 4 }]}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
        <Icon name="back" size={24} color={colors.ink} />
      </Pressable>
      <AppText variant="reviewStep" style={styles.topTitle}>
        Eatlist
      </AppText>
      {mine ? (
        <Pressable onPress={() => setAdding(true)} accessibilityRole="button" accessibilityLabel="Adicionar à lista" style={styles.back}>
          <Icon name="plus-large" size={24} color={colors.ink} />
        </Pressable>
      ) : null}
    </Enter>
  );

  if (query.isPending) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {top}
        <ActivityIndicator color={colors.muted} style={styles.loading} />
      </View>
    );
  }
  if (query.isError || !detail) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {top}
        <StateMessage
          icon="cloche"
          title={query.isError ? "Não foi possível abrir a lista" : "Lista não encontrada"}
          description={query.isError ? "Confira a conexão e tente de novo." : "Ela pode ter sido apagada."}
        />
      </View>
    );
  }

  const empty = detail.meals.length === 0 && detail.restaurants.length === 0;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {top}
      <MealGrid
        meals={detail.meals}
        caption="restaurant"
        backLabel={detail.collection.title}
        bottomInset={insets.bottom + 24}
        refreshControl={refresh}
        header={<ListHeader detail={detail} />}
        empty={
          empty ? (
            <View style={styles.empty}>
              <StateMessage
                icon="cloche"
                title="Lista vazia"
                description={detail.mine ? "Escolha posts seus ou o que você salvou." : "Ainda não tem nada nesta lista."}
              />
              {detail.mine ? <Button label="Adicionar posts" size="small" onPress={() => setAdding(true)} style={styles.emptyButton} /> : null}
            </View>
          ) : undefined
        }
      />
      {detail.mine ? <AddToListSheet detail={detail} visible={adding} onClose={() => setAdding(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingBottom: 4 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1 },
  empty: { alignItems: "center" },
  emptyButton: { marginTop: -8, alignSelf: "center", minWidth: 160 },
  header: { gap: 16, paddingTop: 4, paddingBottom: 10 },
  titleBlock: { gap: 4 },
  section: { gap: 2 },
  loading: { marginTop: 80 },
});
