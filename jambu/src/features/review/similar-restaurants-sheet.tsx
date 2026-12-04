import { StyleSheet, View } from "react-native";
import type { Parecido } from "@/data/api/cadastro-restaurante";
import { useJambuTheme } from "@/design/theme";
import type { Restaurant } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { BottomSheet } from "@/ui/bottom-sheet";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { PressableScale } from "@/ui/pressable-scale";
import { formatarDistancia } from "./new-restaurant-form";

type Props = {
  parecidos: Parecido[] | null;
  nome: string;
  creating: boolean;
  onChoose: (restaurant: Restaurant) => void;
  onCreateAnyway: () => void;
  onClose: () => void;
};

/**
 * Figma 08 · D: a API achou um nome parecido a até 300 m. Tocar escolhe o existente; "criar mesmo assim"
 * manda os ids como distintos. (O cadastro devolve só o resumo: sem foto nem nota nas linhas.)
 */
export function SimilarRestaurantsSheet({ parecidos, nome, creating, onChoose, onCreateAnyway, onClose }: Props) {
  const { colors } = useJambuTheme();
  return (
    <BottomSheet visible={parecidos !== null} title="Já existe um parecido aqui perto" onClose={onClose}>
      <AppText variant="reviewHint" tone="muted">
        Por acaso é algum destes?
      </AppText>
      {(parecidos ?? []).map(({ restaurant, distanciaMetros }) => {
        const meta = [restaurant.location, formatarDistancia(distanciaMetros)].filter(Boolean).join(" · ");
        return (
          <PressableScale
            key={restaurant.id}
            onPress={() => onChoose(restaurant)}
            disabled={creating}
            accessibilityRole="button"
            accessibilityState={{ disabled: creating }}
            accessibilityLabel={`${restaurant.name}, ${meta}`}
            accessibilityHint="Usa este restaurante na avaliação"
            style={styles.row}
          >
            <View style={styles.text}>
              <AppText variant="reviewItem" numberOfLines={1}>
                {restaurant.name}
              </AppText>
              <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
                {meta}
              </AppText>
            </View>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </PressableScale>
        );
      })}
      <Button
        label={`Não, criar “${nome.trim()}” mesmo assim`}
        variant="outline"
        loading={creating}
        onPress={onCreateAnyway}
        style={styles.anyway}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 60, flexDirection: "row", alignItems: "center", gap: 12 },
  text: { flex: 1, gap: 2 },
  anyway: { marginTop: 8 },
});
