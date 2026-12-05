// Figma 08 · B e B2: "Adicionar restaurante". Nome (o que a pessoa buscou), onde fica (GPS ou mapa) e tipo.
// "Adicionar e continuar" cria o restaurante (ou mostra os parecidos, frame D) e segue para as fotos.
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mensagemErroCadastro, type Parecido } from "@/data/api/cadastro-restaurante";
import { obterLocalizacaoPrecisa } from "@/data/localizacao";
import { useCadastroRestaurante, useEnderecoDoPonto } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget } from "@/design/tokens";
import type { Restaurant } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Chips } from "@/ui/chips";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { TextField } from "@/ui/text-field";
import { HereNowCheckbox } from "./here-now-checkbox";
import {
  avisoSemGps,
  CATEGORIAS,
  formularioInicial,
  podeAdicionar,
  pontoEscolhido,
  semPermissaoDeGps,
  type FormularioRestaurante,
} from "./new-restaurant-form";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { MapPreview } from "./pick-location/map-preview";
import { PickLocationModal } from "./pick-location/pick-location-modal";
import { ALTURA_MINIATURA } from "./pick-location/map-view-state";
import { useReviewDraft } from "./review-draft-context";
import { ReviewGlow } from "./review-glow";
import { ReviewHeader } from "./review-header";
import { SimilarRestaurantsSheet } from "./similar-restaurants-sheet";

const margin = 20;
const OPCOES_TIPO = CATEGORIAS.map((c) => ({ value: c.valor, label: c.rotulo }));

type Props = {
  termo: string;
  /** Veio de uma sugestão do Google Maps: o cadastro vai ligado a esse lugar. */
  google?: { googlePlaceId: string; tokenSessao: string };
};

export function NewRestaurantScreen({ termo, google }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { dispatch } = useReviewDraft();
  const cadastro = useCadastroRestaurante();
  const [form, setFormulario] = useState<FormularioRestaurante>(() => formularioInicial(termo));
  const [avisoGps, setAvisoGps] = useState<string | null>(null);
  const [mapaAberto, setMapaAberto] = useState(false);
  const [parecidos, setParecidos] = useState<Parecido[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  // Trava síncrona: dois toques no mesmo quadro não mandam dois pedidos (isPending só muda na próxima renderização).
  const enviando = useRef(false);
  // A pessoa já escolheu (um parecido ou o criado): resposta que chegar depois não troca o restaurante.
  const escolheu = useRef(false);

  // Mexer no formulário apaga o erro do último envio (ele falava do formulário anterior).
  const setForm = (mudar: (atual: FormularioRestaurante) => FormularioRestaurante) => {
    setErro(null);
    setFormulario(mudar);
  };
  const abrirMapa = useCallback(() => setMapaAberto(true), []);
  // Rua e bairro do ponto confirmado, só para mostrar na miniatura (vem do Google pelo servidor, não é guardado).
  const endereco = useEnderecoDoPonto(form.estouNoLocal ? null : form.pontoMapa);
  const closeSource = useCallback(() => {
    // Fechou a escolha das fotos (ou já seguiu para elas e voltou): pode escolher de novo.
    escolheu.current = false;
    setSourceOpen(false);
  }, []);

  // Caixa marcada e ainda sem ponto: pede o GPS preciso (só nesta tela) e fica "localizando" até a resposta.
  // Negado ou sem sinal, a caixa desmarca e aparece o mapa.
  const localizando = form.estouNoLocal && form.pontoGps === null;
  useEffect(() => {
    if (!localizando) return;
    let ativo = true;
    void obterLocalizacaoPrecisa().then((resultado) => {
      if (!ativo) return;
      if (typeof resultado === "string") {
        setAvisoGps(avisoSemGps(resultado));
        setFormulario(semPermissaoDeGps);
      } else setFormulario((atual) => ({ ...atual, pontoGps: resultado }));
    });
    return () => {
      ativo = false;
    };
  }, [localizando]);

  const escolher = (restaurant: Restaurant) => {
    if (escolheu.current) return;
    escolheu.current = true;
    setParecidos(null);
    dispatch({ type: "restaurant", id: restaurant.id });
    setSourceOpen(true);
  };

  const enviar = (distintos?: string[]) => {
    const ponto = pontoEscolhido(form);
    if (!ponto || enviando.current) return;
    enviando.current = true;
    setErro(null);
    cadastro.mutate(
      { dados: { nome: form.nome, categoria: form.categoria, ...ponto, ...google }, distintos },
      {
        onSuccess: (resultado) => (resultado.tipo === "pronto" ? escolher(resultado.restaurant) : setParecidos(resultado.parecidos)),
        onError: (e) => {
          setParecidos(null);
          setErro(mensagemErroCadastro(e));
        },
        onSettled: () => {
          enviando.current = false;
        },
      },
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ReviewGlow />
      <ReviewHeader title="Nova avaliação" titleVariant="reviewStep" closeLabel="Voltar para a busca" onClose={() => router.back()} />
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: 24 }]}
      >
        <Enter index={1} style={styles.intro}>
          <AppText variant="reviewTitle" accessibilityRole="header">
            Adicionar restaurante
          </AppText>
          <AppText variant="postReview" tone="muted">
            Depois da sua avaliação, ele aparece na busca para todo mundo.
          </AppText>
        </Enter>

        <Enter index={2}>
          <TextField
            label="Nome"
            value={form.nome}
            onChangeText={(nome) => setForm((atual) => ({ ...atual, nome }))}
            maxLength={150}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
          />
        </Enter>

        <Enter index={3} style={styles.section}>
          <AppText variant="reviewLabel">Onde fica</AppText>
          <HereNowCheckbox
            checked={form.estouNoLocal}
            locating={localizando}
            onToggle={() => {
              setAvisoGps(null);
              setForm((atual) => ({ ...atual, estouNoLocal: !atual.estouNoLocal }));
            }}
          />
          {avisoGps && !form.estouNoLocal ? (
            <AppText variant="reviewHint" tone="muted" accessibilityLiveRegion="polite">
              {avisoGps}
            </AppText>
          ) : null}
          {form.estouNoLocal ? null : form.pontoMapa ? (
            <MapPreview
              ponto={form.pontoMapa}
              endereco={endereco.data?.texto ?? null}
              atribuicao={endereco.data?.atribuicao ?? null}
              buscandoEndereco={endereco.isFetching}
              onPress={abrirMapa}
            />
          ) : (
            <View style={[styles.preview, { backgroundColor: colors.surface, borderColor: colors.line }]}>
              <Pressable
                onPress={abrirMapa}
                accessibilityRole="button"
                accessibilityLabel="Marcar no mapa"
                style={[styles.mapButton, { backgroundColor: colors.action }]}
              >
                <Icon name="map-pin" size={18} color={colors.onAction} />
                <AppText variant="reviewAction" tone="onAction">
                  Marcar no mapa
                </AppText>
              </Pressable>
            </View>
          )}
        </Enter>

        <Enter index={4} style={styles.section}>
          <AppText variant="reviewLabel">Tipo</AppText>
          <Chips
            options={OPCOES_TIPO}
            value={form.categoria}
            onChange={(categoria) => setForm((atual) => ({ ...atual, categoria }))}
          />
        </Enter>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {erro ? (
          <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite" style={styles.error}>
            {erro}
          </AppText>
        ) : null}
        <Button
          label="Adicionar e continuar"
          onPress={() => enviar()}
          disabled={!podeAdicionar(form)}
          loading={cadastro.isPending && parecidos === null}
        />
      </View>

      <PickLocationModal
        visible={mapaAberto}
        nome={form.nome.trim()}
        inicial={form.pontoMapa ?? form.pontoGps}
        onConfirm={(ponto) => {
          setForm((atual) => ({ ...atual, pontoMapa: ponto }));
          setMapaAberto(false);
        }}
        onClose={() => setMapaAberto(false)}
      />
      <SimilarRestaurantsSheet
        parecidos={parecidos}
        nome={form.nome}
        creating={cadastro.isPending}
        onChoose={escolher}
        onCreateAnyway={() => enviar((parecidos ?? []).map((p) => p.restaurant.id))}
        onClose={() => {
          if (!cadastro.isPending) setParecidos(null);
        }}
      />
      <PhotoSourceSheet visible={sourceOpen} onClose={closeSource} onLeave={closeSource} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: margin, paddingTop: 12, gap: 20 },
  intro: { gap: 6 },
  section: { gap: 8 },
  preview: { height: ALTURA_MINIATURA, borderRadius: 16, borderWidth: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  mapButton: { minHeight: minTarget, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, borderRadius: minTarget / 2 },
  footer: { paddingHorizontal: margin, paddingTop: 8, gap: 8 },
  error: { textAlign: "center" },
});
