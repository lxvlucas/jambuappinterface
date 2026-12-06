import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useJambuTheme } from "@/design/theme";
import { formatRating, maxDishName, type Dish } from "@/domain/jambu";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { Toggle } from "@/ui/toggle";
import { CropEditor } from "./crop/crop-editor";
import { applyDishForm, validateDishForm } from "./dish-form";
import { dishSequence, firstPendingDish } from "./dish-sequence";
import { RatingInput } from "./rating-input";
import { useReviewDraft } from "./review-draft-context";
import { useContentWidth } from "@/ui/shell-layout";

// Figma "Criar pratos · 1 de 2" (393 × 852): foto de 458 de altura que se dissolve no fundo
// (58 de degradê), formulário com margens de 20, botão de 52 no pé.
const photoRatio = 458 / 393;
const fadeHeight = 58;

/**
 * Passo 3 da avaliação: nome, nota e User's Choice de um prato (uma tela por foto).
 * Com `mode=edit` (lápis do card em "Sua avaliação"): "Editar prato", salvar volta e dá para remover.
 */
export function DishScreen() {
  const { id, mode, returnTo } = useLocalSearchParams<{ id?: string; mode?: string; returnTo?: "summary" }>();
  const { draft } = useReviewDraft();
  // O prato desta tela é decidido UMA vez, ao abrir. Sem isso, a tela aberta pela galeria (sem id)
  // recalculava "o primeiro pendente" a cada render: ao salvar o prato 1 ela virava o prato 2
  // por baixo da pilha — e só a última foto aparecia.
  const [dishId] = useState(() => id ?? firstPendingDish(draft.dishes));
  const dish = draft.dishes.find((item) => item.id === dishId);
  // Sem prato pendente (ou removido): segue para a avaliação.
  if (!dish) return <Redirect href="/review/summary" />;
  // key: trocar de prato recomeça o formulário com os dados daquele prato.
  return <DishForm key={dish.id} dish={dish} editing={mode === "edit"} returnTo={returnTo} />;
}

function DishForm({ dish, editing, returnTo }: { dish: Dish; editing: boolean; returnTo?: "summary" }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const width = useContentWidth();
  const { draft, dispatch } = useReviewDraft();
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [name, setName] = useState(dish.name);
  const [rating, setRating] = useState(dish.rating);
  // O selo vem do rascunho, não de uma cópia da tela: só um prato por post tem o User's Choice.
  // Antes cada tela de prato guardava o próprio "ligado" e dava para ver dois ligados ao voltar.
  const choice = draft.choiceDishId === dish.id;
  const setChoice = (on: boolean) => dispatch({ type: "choice", id: on ? dish.id : null });
  const [showErrors, setShowErrors] = useState(false);

  const errors = showErrors ? validateDishForm({ name, rating }) : {};
  const sequence = dishSequence(draft.dishes, dish.id);
  const photoHeight = width * photoRatio;

  const save = () => {
    const found = validateDishForm({ name, rating });
    if (found.name || found.rating) {
      setShowErrors(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (found.name) nameRef.current?.focus();
      return;
    }
    dispatch({ type: "save-dish", dish: applyDishForm(dish, { name, rating }), choice });
    if (editing) router.back();
    else if (sequence.next) pushOnce({ pathname: "/review/dish", params: returnTo ? { id: sequence.next, returnTo } : { id: sequence.next } });
    // Pratos adicionados em "Sua avaliação": volta para a que já está na pilha, sem abrir outra.
    else if (returnTo === "summary") router.dismissTo("/review/summary");
    else pushOnce("/review/summary");
  };

  // Corte (antes ficava na galeria própria): parte sempre da foto com que esta tela abriu,
  // então cortar de novo desfaz um corte ruim. Troca a foto do mesmo prato (nome e nota ficam).
  const [original] = useState(dish.imageUrl);
  const [cropping, setCropping] = useState(false);

  const remove = () =>
    Alert.alert("Remover prato?", "O prato e a foto saem desta avaliação.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Remover",
        style: "destructive",
        onPress: () => {
          dispatch({ type: "remove", id: dish.id });
          router.back();
        },
      },
    ]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: 24 }}
      >
        <View style={{ height: photoHeight }}>
          {/* Foto inteira, sem corte (Figma: "Formulários preservam o original"), sobre um desfoque
              dela mesma que preenche a área — qualquer formato, de 16:9 a 9:16. O desfoque é feito
              uma vez sobre a imagem parada (não é um blur ao vivo), então não pesa no Android. */}
          <Image source={{ uri: dish.imageUrl }} contentFit="cover" blurRadius={24} style={styles.fill} accessible={false} />
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} />
          <Image
            source={{ uri: dish.imageUrl }}
            contentFit="contain"
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Foto do prato"
          />
          {/* Topo escurecido para o cabeçalho ler sobre qualquer foto (o Figma usa um desfoque). */}
          <View pointerEvents="none" style={styles.topShade} />
          <View pointerEvents="none" style={[styles.fade, { backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background})` }]} />
          <Pressable
            onPress={() => setCropping(true)}
            accessibilityRole="button"
            accessibilityLabel="Cortar foto"
            hitSlop={4}
            style={styles.crop}
          >
            <GlassSurface variant="frost" style={styles.round}>
              <Icon name="crop" size={20} color={colors.ink} />
            </GlassSurface>
          </Pressable>
        </View>

        <View style={styles.form}>
          <Enter index={1} style={styles.field}>
            <AppText variant="reviewLabel" tone="muted">
              Nome do prato
            </AppText>
            <GlassSurface
              variant="frost"
              interactive={false}
              style={[styles.input, errors.name ? { borderWidth: 1.5, borderColor: colors.error } : null]}
            >
              <TextInput
                ref={nameRef}
                value={name}
                onChangeText={setName}
                placeholder="Dê um nome ao prato"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Nome do prato"
                maxLength={maxDishName}
                autoCapitalize="sentences"
                returnKeyType="done"
                style={[styles.inputText, { color: colors.ink }]}
              />
            </GlassSurface>
            {errors.name ? (
              <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite">
                {errors.name}
              </AppText>
            ) : null}
          </Enter>

          <Enter index={2} style={styles.field}>
            <AppText variant="reviewLabel" tone="muted">
              Avaliação
              {errors.rating ? <AppText variant="reviewLabel" tone="error">{` · ${errors.rating}`}</AppText> : null}
            </AppText>
            <View style={styles.ratingRow}>
              <RatingInput value={rating} onChange={setRating} />
              <AppText variant="reviewRatingValue" style={styles.ratingValue}>
                {rating ? formatRating(rating) : "—"}
              </AppText>
            </View>
          </Enter>

          <Enter index={3} style={styles.choice}>
            <Icon name="award" size={24} />
            <View style={styles.choiceText}>
              <AppText variant="reviewChoice" style={choice ? { color: colors.rating[5] } : null}>
                User’s Choice
              </AppText>
              <AppText variant="reviewItemMeta" tone="muted">
                O principal prato da refeição na sua opinião.{"\n"}Vira a capa deste post no seu perfil.
              </AppText>
            </View>
            <Toggle value={choice} onChange={setChoice} label="User’s Choice: o principal prato da refeição na sua opinião. Vira a capa deste post no seu perfil." />
          </Enter>
        </View>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        {editing ? (
          <>
            <Button
              label="Salvar alterações"
              variant="glass"
              onPress={save}
              icon={<Icon name="check" size={16} color={colors.ink} />}
            />
            <Pressable onPress={remove} accessibilityRole="button" style={styles.remove}>
              <AppText variant="reviewAction" tone="error">
                Remover prato
              </AppText>
            </Pressable>
          </>
        ) : sequence.next ? (
          <Button
            label="Próximo"
            variant="glass"
            onPress={save}
            icon={<Icon name="next" size={20} color={colors.ink} />}
          />
        ) : (
          <Button label="Adicionar prato" onPress={save} />
        )}
      </View>

      <View style={[styles.header, { top: insets.top + 6 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" hitSlop={4}>
          <GlassSurface variant="frost" style={styles.back}>
            <Icon name="back" size={20} color={colors.ink} />
          </GlassSurface>
        </Pressable>
        <AppText variant="reviewDishTitle" accessibilityRole="header" style={styles.title}>
          {editing ? "Editar prato" : "Novo prato"}
        </AppText>
        {!editing && sequence.total > 1 ? (
          <AppText variant="reviewTile" tone="muted" accessibilityLabel={`Prato ${sequence.position} de ${sequence.total}`}>
            {sequence.position} de {sequence.total}
          </AppText>
        ) : null}
      </View>

      <CropEditor
        uri={cropping ? original : null}
        onCancel={() => setCropping(false)}
        onDone={(photo) => {
          dispatch({ type: "replace-photo", from: dish.imageUrl, photo });
          setCropping(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  fill: { width: "100%", height: "100%" },
  topShade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 110,
    backgroundImage: "linear-gradient(to bottom, rgba(16,17,16,0.55), rgba(16,17,16,0))",
  },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0, height: fadeHeight },
  form: { marginTop: -27, paddingHorizontal: 20, gap: 16 },
  field: { gap: 6 },
  input: { height: 48, borderRadius: 24, paddingHorizontal: 16, justifyContent: "center" },
  inputText: { fontFamily: "Figtree", fontWeight: "500", fontSize: 18, paddingVertical: 0 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 12, marginLeft: -6 },
  ratingValue: { flex: 1, textAlign: "right", minWidth: 64 },
  choice: { minHeight: 58, flexDirection: "row", alignItems: "center", gap: 12 },
  choiceText: { flex: 1, gap: 1 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
  remove: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  header: { position: "absolute", left: 20, right: 20, flexDirection: "row", alignItems: "center", gap: 16 },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  // Acima do degradê do pé da foto, para não sumir nele.
  crop: { position: "absolute", left: 20, bottom: fadeHeight + 8 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  title: { flex: 1 },
});
