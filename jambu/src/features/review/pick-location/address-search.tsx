// Figma 08 · C/C2: campo "Digite o endereço." no topo do "Onde fica?". A pessoa digita para chegar na área e
// arrasta o mapa para ajustar: escolher uma sugestão só move a câmera; quem confirma o ponto é ela.
// Sugestões e ponto do Google não são guardados nem logados. Um token de sessão do Places por busca: escolher uma
// sugestão fecha a sessão (as sugestões saem de graça) e a próxima busca começa outra.
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { ActivityIndicator, Keyboard, Pressable, StyleSheet, TextInput, View } from "react-native";
import type { PontoDoLugar, SugestaoEndereco } from "@/data/api/busca-endereco";
import { useLocalizarEndereco, useSugestoesEndereco } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget, radius, space, type as tipografia } from "@/design/tokens";
import { AppText } from "@/ui/app-text";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { estadoBusca } from "./address-search-state";

type Props = { onLocate: (ponto: PontoDoLugar) => void };

/** Linha de sugestão (Figma C2): rua e bairro em duas linhas, alvo de toque acima do mínimo. */
const ALTURA_LINHA = Math.max(minTarget, 56);
const NAO_ACHOU = "Não deu para achar esse lugar no mapa. Arraste até ele.";

export function AddressSearch({ onLocate }: Props) {
  const { colors } = useJambuTheme();
  const [texto, setTexto] = useState("");
  const [focado, setFocado] = useState(false);
  // Texto que veio de uma sugestão escolhida: não busca de novo (gastaria outro pedido ao Google).
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tokenSessao, setTokenSessao] = useState(randomUUID);
  const termo = texto === escolhido ? "" : texto;
  const consulta = useSugestoesEndereco(termo, tokenSessao);
  const localizar = useLocalizarEndereco();
  const estado = estadoBusca(termo, {
    carregando: consulta.isFetching,
    erro: consulta.isError,
    resposta: consulta.data ?? null,
  });

  const escolher = (sugestao: SugestaoEndereco) => {
    Keyboard.dismiss();
    setEscolhido(sugestao.principal);
    setTexto(sugestao.principal);
    setAviso(null);
    localizar.mutate(
      { id: sugestao.id, tokenSessao },
      {
        onSuccess: (ponto) => (ponto ? onLocate(ponto) : setAviso(NAO_ACHOU)),
        onError: () => setAviso(NAO_ACHOU),
        // Sessão fechada pelo Details: a próxima busca usa outro token.
        onSettled: () => setTokenSessao(randomUUID()),
      },
    );
  };

  const mostrarLista = focado && estado.tipo !== "oculta";
  return (
    <View style={styles.root} pointerEvents="box-none">
      <GlassSurface variant="frost" interactive={false} style={styles.campo}>
        <TextInput
          value={texto}
          onChangeText={(novo) => {
            setTexto(novo);
            setAviso(null);
          }}
          onFocus={() => setFocado(true)}
          onBlur={() => setFocado(false)}
          placeholder="Digite o endereço."
          placeholderTextColor={colors.muted}
          accessibilityLabel="Buscar endereço"
          accessibilityHint="Rua, bairro ou ponto de referência. O mapa vai até lá e você ajusta o ponto."
          autoCorrect={false}
          returnKeyType="search"
          maxLength={100}
          style={[styles.input, { color: colors.ink }]}
        />
        {localizar.isPending ? (
          <ActivityIndicator size="small" color={colors.action} />
        ) : texto ? (
          // O clearButtonMode do TextInput só existe no iOS: o botão de limpar é nosso.
          <Pressable
            onPress={() => {
              setTexto("");
              setAviso(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Limpar endereço"
            hitSlop={space[12]}
            style={styles.limpar}
          >
            <Icon name="close-small" size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </GlassSurface>
      {mostrarLista ? (
        <View style={[styles.lista, { backgroundColor: colors.surface }]}>
          {estado.tipo === "buscando" ? (
            <AppText variant="reviewHint" tone="muted" style={styles.mensagem}>
              Buscando…
            </AppText>
          ) : estado.tipo === "aviso" ? (
            <AppText variant="reviewHint" tone="muted" accessibilityLiveRegion="polite" style={styles.mensagem}>
              {estado.texto}
            </AppText>
          ) : estado.tipo === "lista" ? (
            <>
              {/* Até 5 sugestões (limite do Google): .map basta, sem virtualizar. */}
              {estado.itens.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => escolher(item)}
                  accessibilityRole="button"
                  accessibilityLabel={[item.principal, item.secundario].filter(Boolean).join(", ")}
                  style={styles.item}
                >
                  <Icon name="location" size={20} color={colors.muted} />
                  <View style={styles.itemTexto}>
                    <AppText variant="reviewOrigin" numberOfLines={1}>
                      {item.principal}
                    </AppText>
                    {item.secundario ? (
                      <AppText variant="reviewOriginMeta" tone="muted" numberOfLines={1}>
                        {item.secundario}
                      </AppText>
                    ) : null}
                  </View>
                </Pressable>
              ))}
              <AppText variant="reviewTiny" tone="muted" style={styles.atribuicao}>
                {estado.atribuicao}
              </AppText>
            </>
          ) : null}
        </View>
      ) : aviso ? (
        <View style={[styles.lista, { backgroundColor: colors.surface }]}>
          <AppText variant="reviewHint" tone="muted" accessibilityLiveRegion="polite" style={styles.mensagem}>
            {aviso}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: "absolute", top: space[12], left: space[20], right: space[20], gap: space[8] },
  campo: {
    height: minTarget,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    gap: space[8],
    paddingHorizontal: space[16],
  },
  input: { ...tipografia.reviewField, flex: 1, height: "100%", paddingVertical: 0 },
  limpar: { width: space[24], height: space[24], alignItems: "center", justifyContent: "center" },
  lista: { borderRadius: radius[16], paddingTop: space[4], paddingBottom: space[8] },
  item: { minHeight: ALTURA_LINHA, flexDirection: "row", alignItems: "center", gap: space[12], paddingHorizontal: space[16] },
  itemTexto: { flex: 1, gap: 2 },
  mensagem: { paddingHorizontal: space[16], paddingVertical: space[12] },
  atribuicao: { alignSelf: "flex-end", paddingHorizontal: space[16], paddingTop: space[4] },
});
