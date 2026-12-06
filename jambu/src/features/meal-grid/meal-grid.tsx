import { FlashList } from "@shopify/flash-list";
import type { ReactElement } from "react";
import { type RefreshControlProps, View } from "react-native";
import type { Meal } from "@/domain/jambu";
import { pushOnce } from "@/ui/navigate";
import { MealTile, tileColumns, tileGap } from "./meal-tile";
import { useContentWidth } from "@/ui/shell-layout";

type Props = {
  meals: readonly Meal[];
  caption: "restaurant" | "author";
  /** Cabeçalho da tela (perfil, restaurante): rola junto com a grade. */
  header: ReactElement;
  /** Mostrado no lugar da grade quando não há meals. */
  empty?: ReactElement;
  /** Espaço no fim para não ficar atrás da navbar. */
  bottomInset: number;
  /** De onde se veio, para o "‹ Voltar" do post. */
  backLabel: string;
  /** "Puxar para atualizar" (usePullRefresh). */
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Perto do fim da grade: carrega a próxima página. */
  onEndReached?: () => void;
};

const margin = 16;

/** Grade de meals em 3 colunas (Figma "Grade de meals"): margens de 16, vão de 4, lista virtualizada. */
export function MealGrid({ meals, caption, header, empty, bottomInset, backLabel, refreshControl, onEndReached }: Props) {
  const width = useContentWidth();
  const tileWidth = (width - margin * 2 - tileGap * (tileColumns - 1)) / tileColumns;
  const open = (id: string) => pushOnce({ pathname: "/meal/[id]", params: { id, from: backLabel } });
  return (
    <FlashList
      data={meals}
      numColumns={tileColumns}
      keyExtractor={(meal) => meal.id}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      refreshControl={refreshControl}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      contentContainerStyle={{ paddingHorizontal: margin, paddingBottom: bottomInset }}
      renderItem={({ item, index }) => (
        <View
          style={{
            marginRight: index % tileColumns === tileColumns - 1 ? 0 : tileGap,
            marginBottom: tileGap,
          }}
        >
          <MealTile meal={item} width={tileWidth} caption={caption} onPress={open} />
        </View>
      )}
    />
  );
}
