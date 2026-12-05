// Figma 08 · B, B2 e B3: "Adicionar restaurante". Nome (o que a pessoa buscou), onde fica (GPS ou mapa) e tipo.
// "Adicionar e continuar" cria o restaurante (ou mostra os parecidos, frame D) e segue para as fotos.
// E5: vindo de uma sugestão do Google, o endereço do Google já fica marcado e um pop-up pergunta se a pessoa está
// no restaurante ("Sim" usa o GPS). "Mudar" abre o mapa no ponto do Google.
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { mensagemErroCadastro, type Parecido } from "@/data/api/cadastro-restaurante";
import { obterLocalizacaoPrecisa } from "@/data/localizacao";
import { useCadastroRestaurante, useEnderecoDoPonto, useLocalizarEndereco } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import type { Restaurant } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Chips } from "@/ui/chips";
import { Enter } from "@/ui/enter";
import { TextField } from "@/ui/text-field";
import { HereNowCheckbox } from "./here-now-checkbox";
import { HereNowSheet } from "./here-now-sheet";
import {
  avisoSemGps,
  CATEGORIAS,
  confirmarPontoMapa,
  dadosDoPonto,
  formularioDoGoogle,
  formularioInicial,
  opcaoOutroEndereco,
  podeAdicionar,
  responderAqui,
  semPermissaoDeGps,
  type Ponto,
  usarGps,
  usarPontoMapa,
  type FormularioRestaurante,
} from "./new-restaurant-form";
import { OtherAddressOption } from "./other-address-option";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { PickLocationModal } from "./pick-location/pick-location-modal";
import { useReviewDraft } from "./review-draft-context";
import { ReviewGlow } from "./review-glow";
import { ReviewHeader } from "./review-header";
import { SimilarRestaurantsSheet } from "./similar-restaurants-sheet";

const margin = 20;
const OPCOES_TIPO = CATEGORIAS.map((c) => ({ value: c.valor, label: c.rotulo }));

type Props = {
  termo: string;
  /** Veio de uma sugestão do Google Maps: o cadastro vai ligado a esse lugar; `endereco` só é exibido. */
  google?: { googlePlaceId: string; tokenSessao: string; endereco: string | null };
};

export function NewRestaurantScreen({ termo, google }: Props) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { dispatch } = useReviewDraft();
  const cadastro = useCadastroRestaurante();
  const [form, setFormulario] = useState<FormularioRestaurante>(() =>
    google ? formularioDoGoogle(termo, google.endereco) : formularioInicial(termo),
  );
  const doGoogle = google !== undefined;
  // Ponto do Google só para posicionar o mapa no "Mudar". Confirmado sem mexer, vai como MAPA e a API, a até
  // 10 m do ponto do Google, mantém a origem GOOGLE (com prazo); com GOOGLE a API pega o dela.
  const localizar = useLocalizarEndereco();
  // undefined: ainda não pediu; null: pediu e o Google não deu o ponto (não pede de novo: cada pedido é pago).
  const [pontoGoogle, setPontoGoogle] = useState<Ponto | null | undefined>(undefined);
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
  const { mutate: localizarGoogle, isPending: localizandoGoogle } = localizar;
  // Trava síncrona como a do envio: dois toques no mesmo quadro não fazem dois pedidos pagos.
  const pedindoPontoGoogle = useRef(false);
  const abrirMapa = useCallback(() => {
    if (pedindoPontoGoogle.current) return;
    if (!google || pontoGoogle !== undefined) {
      setMapaAberto(true);
      return;
    }
    // Primeira vez no modo Google: o mapa abre no ponto do Google; sem resposta, abre sem ponto inicial.
    pedindoPontoGoogle.current = true;
    localizarGoogle(
      { id: google.googlePlaceId, tokenSessao: google.tokenSessao },
      {
        onSuccess: (ponto) => setPontoGoogle(ponto && { latitude: ponto.latitude, longitude: ponto.longitude }),
        onError: () => setPontoGoogle(null),
        onSettled: () => {
          pedindoPontoGoogle.current = false;
          setMapaAberto(true);
        },
      },
    );
  }, [google, pontoGoogle, localizarGoogle]);
  // Rua e bairro do ponto confirmado, só para mostrar na opção (vem do Google pelo servidor, não é guardado).
  // Continua aparecendo com o GPS marcado: a opção vira "Selecionar" com o mesmo endereço.
  const endereco = useEnderecoDoPonto(form.pontoMapa);
  const outroEndereco = opcaoOutroEndereco(form, endereco.data ?? null, endereco.isFetching || localizandoGoogle);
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
        setAvisoGps(avisoSemGps(resultado, doGoogle));
        setFormulario(semPermissaoDeGps);
      } else setFormulario((atual) => ({ ...atual, pontoGps: resultado }));
    });
    return () => {
      ativo = false;
    };
  }, [localizando, doGoogle]);

  const escolher = (restaurant: Restaurant) => {
    if (escolheu.current) return;
    escolheu.current = true;
    setParecidos(null);
    dispatch({ type: "restaurant", id: restaurant.id });
    setSourceOpen(true);
  };

  const enviar = (distintos?: string[]) => {
    const ponto = dadosDoPonto(form);
    if (!ponto || form.perguntaAqui || enviando.current) return;
    enviando.current = true;
    setErro(null);
    // O endereço do Google não vai: só o id e o token (a API guarda só o id).
    const ligacao = google ? { googlePlaceId: google.googlePlaceId, tokenSessao: google.tokenSessao } : {};
    cadastro.mutate(
      { dados: { nome: form.nome, categoria: form.categoria, ...ponto, ...ligacao }, distintos },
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
          <View accessibilityRole="radiogroup">
            <HereNowCheckbox
              checked={form.estouNoLocal}
              locating={localizando}
              onSelect={() => {
                setAvisoGps(null);
                setForm(usarGps);
              }}
            />
            <OtherAddressOption opcao={outroEndereco} onOpenMap={abrirMapa} onSelect={() => setForm(usarPontoMapa)} />
          </View>
          {avisoGps && !form.estouNoLocal ? (
            <AppText variant="reviewHint" tone="muted" accessibilityLiveRegion="polite">
              {avisoGps}
            </AppText>
          ) : null}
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
        inicial={form.pontoMapa ?? pontoGoogle ?? form.pontoGps}
        onConfirm={(ponto) => {
          setForm((atual) => confirmarPontoMapa(atual, ponto));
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
      <HereNowSheet visible={form.perguntaAqui} onAnswer={(sim) => setForm((atual) => responderAqui(atual, sim))} />
      <PhotoSourceSheet visible={sourceOpen} onClose={closeSource} onLeave={closeSource} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: margin, paddingTop: 12, gap: 20 },
  intro: { gap: 6 },
  section: { gap: 8 },
  footer: { paddingHorizontal: margin, paddingTop: 8, gap: 8 },
  error: { textAlign: "center" },
});
