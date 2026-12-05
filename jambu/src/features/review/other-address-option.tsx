import { Pressable, StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { minTarget, space } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { Icon } from "@/ui/icon";
import type { OpcaoOutroEndereco } from "./new-restaurant-form";

type Props = { opcao: OpcaoOutroEndereco; onOpenMap: () => void; onSelect: () => void };

/**
 * Figma 08 · B2/B3/B3b: segunda opção de "Onde fica". Sem ponto, "Abrir" leva ao mapa; com ponto, mostra a rua e o
 * bairro do Google (só exibidos, com a atribuição) e "Mudar" (marcada) ou "Selecionar" (GPS marcado).
 */
export function OtherAddressOption({ opcao, onOpenMap, onSelect }: Props) {
  const { colors } = useJambuTheme();
  const { titulo, subtitulo, atribuicao, acao, marcada } = opcao;
  const selecionar = acao === "Selecionar";
  return (
    <Pressable
      onPress={selecionar ? onSelect : onOpenMap}
      // Com ponto marcado é a segunda opção do grupo (rádio); sem ponto, "Abrir" é só um botão que leva ao mapa.
      accessibilityRole={acao === "Abrir" ? "button" : "radio"}
      accessibilityState={acao === "Abrir" ? undefined : { checked: marcada }}
      accessibilityLabel={[titulo, subtitulo].filter(Boolean).join(", ")}
      accessibilityHint={selecionar ? "Usa o ponto marcado no mapa" : "Abre o mapa para marcar onde o restaurante fica"}
      style={styles.row}
    >
      <Icon name="location" size={20} color={marcada ? colors.action : colors.muted} />
      <View style={styles.text}>
        <AppText variant="reviewOrigin" tone={marcada ? "action" : "ink"} numberOfLines={1}>
          {titulo}
        </AppText>
        {subtitulo ? (
          <AppText variant="reviewOriginMeta" tone={marcada ? "action" : "muted"} numberOfLines={1}>
            {subtitulo}
          </AppText>
        ) : null}
        {atribuicao ? (
          <AppText variant="reviewTiny" tone="muted">
            {atribuicao}
          </AppText>
        ) : null}
      </View>
      <AppText variant="reviewOptionAction" tone={selecionar ? "ink" : "action"}>
        {acao}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: Math.max(minTarget, 56), flexDirection: "row", alignItems: "center", gap: space[12], paddingHorizontal: space[16] },
  text: { flex: 1, gap: 2 },
});
