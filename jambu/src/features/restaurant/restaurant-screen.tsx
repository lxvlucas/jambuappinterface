import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRestaurantPage, useToggleRestaurantSave, type RestaurantPage } from "@/data/profile-queries";
import { useJambuTheme } from "@/design/theme";
import { formatCount, restaurantSummary, sortMeals, type MealSort } from "@/domain/meals";
import { StateMessage } from "@/features/feed/feed-states";
import { OverallGauge } from "@/features/meal/overall-gauge";
import { MealGrid } from "@/features/meal-grid/meal-grid";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Chips } from "@/ui/chips";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { usePullRefresh } from "@/ui/pull-refresh";
import { pushOnce } from "@/ui/navigate";

// Figma "Restaurante · iOS · críticas recentes".
const filters: { value: MealSort; label: string }[] = [
  { value: "recent", label: "Mais recentes" },
  { value: "oldest", label: "Mais antigas" },
  { value: "liked", label: "Mais curtidas" },
];

const plural = (count: number, one: string, many: string) => `${formatCount(count)} ${count === 1 ? one : many}`;

function RestaurantHeader({ page, sort, onSort }: { page: RestaurantPage; sort: MealSort; onSort: (sort: MealSort) => void }) {
  const { colors } = useJambuTheme();
  const save = useToggleRestaurantSave();
  const { restaurant, saved } = page;
  const summary = restaurantSummary(page.meals);
  return (
    <View style={styles.header}>
      <Enter index={1} style={styles.titleRow}>
        <View style={styles.titleText}>
          <AppText variant="restaurantTitle" numberOfLines={2} accessibilityRole="header">
            {restaurant.name}
          </AppText>
          <View style={styles.address}>
            <Icon name="location" size={16} color={colors.muted} />
            <AppText variant="reviewLabel" tone="muted" numberOfLines={1} style={styles.flex}>
              {restaurant.location}
            </AppText>
          </View>
          <AppText variant="reviewItemMeta" tone="muted">
            {plural(summary.reviews, "avaliação", "avaliações")} · {plural(summary.dishes, "prato avaliado", "pratos avaliados")}
          </AppText>
        </View>
        <OverallGauge rating={summary.average} />
      </Enter>
      <Enter index={2} style={styles.actions}>
        {/* Abre a avaliação já neste restaurante (pula o "Onde foi essa experiência?"). */}
        <Button
          label="Avaliar aqui"
          size="small"
          onPress={() => pushOnce({ pathname: "/review", params: { restaurantId: restaurant.id } })}
          style={styles.flex}
        />
        <Button
          label={saved ? "Salvo na Eatlist" : "Salvar na Eatlist"}
          variant="outline"
          size="small"
          onPress={() => save.mutate(restaurant.id)}
          style={styles.flex}
        />
      </Enter>
      <Enter index={3} style={styles.recent}>
        <AppText variant="postSection">Críticas recentes</AppText>
        <Chips options={filters} value={sort} onChange={onSort} />
      </Enter>
    </View>
  );
}

/** Página do restaurante: nome, endereço, Overall, avaliar aqui, salvar e as críticas em grade. */
export function RestaurantScreen({ id }: { id: string }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const query = useRestaurantPage(id);
  const [sort, setSort] = useState<MealSort>("recent");
  const page = query.data;
  const refresh = usePullRefresh(query.refetch);

  const top = (
    <Enter index={0} style={[styles.top, { paddingTop: insets.top + 4 }]}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
        <Icon name="back" size={24} color={colors.ink} />
      </Pressable>
      <AppText variant="reviewStep">Restaurante</AppText>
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
  if (query.isError || !page) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {top}
        <StateMessage
          icon="map-pin"
          title={query.isError ? "Não foi possível abrir o restaurante" : "Restaurante não encontrado"}
          description={query.isError ? "Confira a conexão e tente de novo." : "Ele pode ter saído do catálogo."}
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {top}
      <MealGrid
        meals={sortMeals(page.meals, sort)}
        caption="author"
        backLabel="Restaurante"
        bottomInset={insets.bottom + 24}
        header={<RestaurantHeader page={page} sort={sort} onSort={setSort} />}
        refreshControl={refresh}
        empty={
          <StateMessage
            icon="cloche"
            title="Ninguém avaliou ainda"
            description="Seja a primeira pessoa a contar como foi: toque em Avaliar aqui."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingBottom: 4 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  header: { gap: 16, paddingTop: 4, paddingBottom: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  titleText: { flex: 1, gap: 4 },
  address: { flexDirection: "row", alignItems: "center", gap: 6 },
  actions: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  recent: { gap: 12 },
  loading: { marginTop: 80 },
});
