import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { pictures } from "@/data/fixtures/pictures";
import { usePickerData, type PickerData, type RestaurantRow } from "@/data/eatlist-queries";
import { useJambuTheme } from "@/design/theme";
import { neighborhoodOf } from "@/domain/explore";
import type { Meal } from "@/domain/jambu";
import { listCover, pickerSummary, selectionNumber, toggleSelection, type ListCover, type PickItem } from "@/domain/lists";
import { mealCover } from "@/domain/meals";
import { StateMessage } from "@/features/feed/feed-states";
import { MealTile } from "@/features/meal-grid/meal-tile";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { TabBar } from "@/ui/tab-bar";
import { ListCoverView } from "./list-cover-view";

type Tab = "mine" | "saved";
const tabs: { value: Tab; label: string }[] = [
  { value: "mine", label: "Seus posts" },
  { value: "saved", label: "Salvos" },
];

type Item =
  | { type: "header"; key: string; title: string }
  | { type: "meal"; key: string; meal: Meal }
  | { type: "restaurant"; key: string; row: RestaurantRow }
  | { type: "empty"; key: string; title: string; description: string };

// Figma: grade de 3 colunas em 361 de largura (margens de 16) com vão de 4.
const margin = 16;
const gap = 4;
const keyOf = (item: PickItem) => `${item.kind}:${item.id}`;

function buildItems(tab: Tab, data: PickerData): Item[] {
  if (tab === "mine") {
    if (!data.mine.length) {
      return [{ type: "empty", key: "empty", title: "Você ainda não postou", description: "Seus posts aparecem aqui para entrar nas listas." }];
    }
    return data.mine.map((meal) => ({ type: "meal", key: `m-${meal.id}`, meal }));
  }
  const items: Item[] = [];
  if (data.savedMeals.length) {
    items.push({ type: "header", key: "h-m", title: "Posts" }, ...data.savedMeals.map((meal) => ({ type: "meal" as const, key: `s-${meal.id}`, meal })));
  }
  if (data.savedRestaurants.length) {
    items.push(
      { type: "header", key: "h-r", title: "Restaurantes" },
      ...data.savedRestaurants.map((row) => ({ type: "restaurant" as const, key: `r-${row.restaurant.id}`, row })),
    );
  }
  if (!items.length) {
    items.push({ type: "empty", key: "empty", title: "Nada salvo ainda", description: "Posts e restaurantes que você salvar aparecem aqui." });
  }
  return items;
}

/** Capa que a lista nova vai ter com o que está escolhido (a mesma regra da Eatlist). */
function selectionCover(selection: readonly PickItem[], data: PickerData, photo: string | null): ListCover {
  const meals = new Map([...data.mine, ...data.savedMeals].map((meal) => [meal.id, meal]));
  const places = new Map(data.savedRestaurants.map((row) => [row.restaurant.id, row]));
  const urls = (kind: PickItem["kind"]) =>
    selection
      .filter((item) => item.kind === kind)
      .map((item) => {
        if (kind === "restaurant") return places.get(item.id)?.coverUrl;
        const meal = meals.get(item.id);
        return meal ? mealCover(meal)?.imageUrl : undefined;
      })
      .filter((url): url is string => !!url);
  return listCover({ photo, meals: urls("meal"), restaurants: urls("restaurant") });
}

/** Selo do canto: número verde quando escolhido, círculo vazio quando não, ✓ apagado quando já está na lista. */
function SelectionBadge({ number, already }: { number: number | null; already: boolean }) {
  const { colors } = useJambuTheme();
  if (already) {
    return (
      <View style={[styles.badge, styles.badgeOff]}>
        <Icon name="check" size={16} color={colors.ink} />
      </View>
    );
  }
  return number === null ? (
    <View style={[styles.badge, styles.badgeOff]} />
  ) : (
    <View style={[styles.badge, { backgroundColor: colors.action }]}>
      <AppText variant="reviewBadge" tone="onAction">
        {number}
      </AppText>
    </View>
  );
}

function Selectable({
  number,
  already,
  height,
  children,
}: {
  number: number | null;
  already: boolean;
  height: number;
  children: ReactNode;
}) {
  const { colors } = useJambuTheme();
  return (
    <View style={already && styles.already}>
      {children}
      <View pointerEvents="none" style={[styles.overlay, { height }]}>
        {number !== null ? <View style={[styles.ring, { height, borderColor: colors.action }]} /> : null}
        <SelectionBadge number={number} already={already} />
      </View>
    </View>
  );
}

function RestaurantTile({ row, width, onPress, label }: { row: RestaurantRow; width: number; onPress: () => void; label: string }) {
  const { colors } = useJambuTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width }}>
      <View style={[styles.restaurantPhoto, { width, height: width, backgroundColor: colors.surface }]}>
        {row.coverUrl ? (
          <Image source={pictures[row.coverUrl] ?? { uri: row.coverUrl }} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
        ) : (
          <Icon name="map-pin" size={28} color={colors.muted} />
        )}
      </View>
      <AppText variant="reviewBadge" numberOfLines={1} style={styles.restaurantName}>
        {row.restaurant.name}
      </AppText>
      <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
        {neighborhoodOf(row.restaurant.location)}
      </AppText>
    </Pressable>
  );
}

type Props = {
  mode: "create" | "add";
  /** Foto de capa escolhida em "Nova lista" (só no modo create). */
  photo?: string | null;
  /** Capa mostrada na barra no modo add: a da lista que recebe os itens. */
  targetCover?: ListCover;
  /** Itens que já estão na lista (modo add): aparecem apagados e não dá para escolher. */
  already?: readonly PickItem[];
  actionLabel: string;
  submitting: boolean;
  error: string | null;
  onSubmit: (selection: PickItem[]) => void;
};

/**
 * "Escolher posts" (Figma): abas Seus posts · Salvos, toque escolhe e numera na ordem, barra fixa
 * com a capa resultante. O mesmo seletor serve para "Adicionar à lista" (os itens entram no fim).
 */
export function PostPicker({ mode, photo = null, targetCover, already = [], actionLabel, submitting, error, onSubmit }: Props) {
  const { colors } = useJambuTheme();
  const { width } = useWindowDimensions();
  const query = usePickerData();
  const [tab, setTab] = useState<Tab>("mine");
  const [selection, setSelection] = useState<PickItem[]>([]);
  const cellWidth = (width - margin * 2 + gap) / 3;
  const tileWidth = cellWidth - gap;
  const taken = new Set(already.map(keyOf));
  const summary = pickerSummary(selection, { mode, photo: !!photo });

  const toggle = (item: PickItem) => {
    if (taken.has(keyOf(item))) return;
    setSelection((current) => toggleSelection(current, item));
  };
  const labelFor = (name: string, item: PickItem) => {
    if (taken.has(keyOf(item))) return `${name}, já está na lista`;
    const number = selectionNumber(selection, item);
    return number === null ? name : `${name}, escolhido ${number}º`;
  };

  if (query.isPending) return <ActivityIndicator color={colors.muted} style={styles.loading} />;
  if (query.isError) {
    return <StateMessage icon="no-network" title="Não foi possível carregar" description="Confira a conexão e tente de novo." />;
  }
  const data = query.data;
  const items = buildItems(tab, data);
  const cover = mode === "add" && targetCover ? targetCover : selectionCover(selection, data, photo);

  return (
    <View style={styles.fill}>
      <TabBar tabs={tabs} value={tab} onChange={setTab} inset={margin} />
      <FlashList
        data={items}
        key={tab}
        numColumns={3}
        keyExtractor={(item) => item.key}
        getItemType={(item) => item.type}
        overrideItemLayout={(layout, item) => {
          if (item.type === "header" || item.type === "empty") layout.span = 3;
        }}
        extraData={selection}
        contentContainerStyle={{ paddingHorizontal: margin - gap / 2, paddingTop: 12, paddingBottom: 140 }}
        renderItem={({ item }) => {
          switch (item.type) {
            case "header":
              return (
                <AppText variant="reviewStep" style={styles.section}>
                  {item.title}
                </AppText>
              );
            case "empty":
              return <StateMessage icon="cloche" title={item.title} description={item.description} />;
            case "meal": {
              const pick: PickItem = { kind: "meal", id: item.meal.id };
              const height = (tileWidth * 4) / 3;
              return (
                <View style={styles.cell}>
                  <Selectable number={selectionNumber(selection, pick)} already={taken.has(keyOf(pick))} height={height}>
                    <MealTile
                      meal={item.meal}
                      width={tileWidth}
                      caption="restaurant"
                      onPress={() => toggle(pick)}
                      accessibilityLabel={labelFor(item.meal.restaurant.name, pick)}
                      selected={selectionNumber(selection, pick) !== null}
                    />
                  </Selectable>
                </View>
              );
            }
            case "restaurant": {
              const pick: PickItem = { kind: "restaurant", id: item.row.restaurant.id };
              return (
                <View style={[styles.cell, styles.restaurantCell]}>
                  <Selectable number={selectionNumber(selection, pick)} already={taken.has(keyOf(pick))} height={tileWidth}>
                    <RestaurantTile row={item.row} width={tileWidth} onPress={() => toggle(pick)} label={labelFor(item.row.restaurant.name, pick)} />
                  </Selectable>
                </View>
              );
            }
          }
        }}
      />
      <View pointerEvents="none" style={[styles.fade, { backgroundImage: `linear-gradient(to bottom, transparent, ${colors.background} 55%)` }]} />
      <View style={styles.bar}>
        <ListCoverView cover={cover} size={48} radius={10} />
        <View style={styles.summary} accessibilityLiveRegion="polite">
          <AppText variant="profileName" numberOfLines={1}>
            {summary.title}
          </AppText>
          <AppText variant="reviewItemMeta" tone={error ? "error" : "muted"} numberOfLines={1}>
            {error ?? summary.hint}
          </AppText>
        </View>
        <Button
          label={actionLabel}
          size="medium"
          loading={submitting}
          disabled={mode === "add" && selection.length === 0}
          onPress={() => onSubmit(selection)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  loading: { marginTop: 80 },
  section: { paddingHorizontal: gap / 2, paddingTop: 8, paddingBottom: 10 },
  cell: { paddingHorizontal: gap / 2, paddingBottom: gap },
  restaurantCell: { paddingBottom: 12 },
  already: { opacity: 0.4 },
  overlay: { position: "absolute", left: 0, right: 0, top: 0 },
  ring: { position: "absolute", left: 0, right: 0, top: 0, borderWidth: 2.5, borderRadius: 12 },
  badge: { position: "absolute", left: 6, top: 6, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  badgeOff: { backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.9)" },
  restaurantPhoto: { borderRadius: 12, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  restaurantName: { marginTop: 6 },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 150 },
  bar: { position: "absolute", left: margin, right: margin, bottom: 8, height: 52, flexDirection: "row", alignItems: "center", gap: 12 },
  summary: { flex: 1, gap: 2 },
});
