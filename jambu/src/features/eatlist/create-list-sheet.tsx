import { Image } from "expo-image";
import { launchImageLibraryAsync } from "expo-image-picker";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { useCreateList } from "@/data/eatlist-queries";
import { useJambuTheme } from "@/design/theme";
import { maxListDescription, maxListTitle, validateListForm, type PickItem } from "@/domain/lists";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { ListSheet } from "./list-sheet";
import { PostPicker } from "./post-picker";

type Step = "form" | "pick";

/** Capa opcional (Figma "Capa · adicionar foto" / "Capa · foto escolhida"): 88 × 88, cantos de 16. */
function CoverPicker({ photo, onChange }: { photo: string | null; onChange: (photo: string | null) => void }) {
  const { colors } = useJambuTheme();
  const choose = async () => {
    const result = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!result.canceled && result.assets[0]) onChange(result.assets[0].uri);
  };
  const press = () => {
    if (!photo) {
      void choose();
      return;
    }
    Alert.alert("Capa da lista", undefined, [
      { text: "Trocar foto", onPress: () => void choose() },
      { text: "Remover foto", style: "destructive", onPress: () => onChange(null) },
      { text: "Cancelar", style: "cancel" },
    ]);
  };
  return (
    <View style={styles.coverRow}>
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityLabel={photo ? "Capa da lista: trocar ou remover a foto" : "Adicionar foto de capa"}
        style={({ pressed }) => [
          styles.cover,
          { backgroundColor: colors.surface },
          !photo && [styles.coverEmpty, { borderColor: colors.muted }],
          pressed && styles.pressed,
        ]}
      >
        {photo ? (
          <>
            <Image source={{ uri: photo }} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
            <View style={styles.coverSwap}>
              <Icon name="camera-small" size={16} color="#F7F9F6" />
            </View>
          </>
        ) : (
          <>
            <Icon name="image" size={24} color={colors.ink} />
            <AppText variant="reviewItemMeta">Adicionar</AppText>
          </>
        )}
      </Pressable>
      <View style={styles.coverText}>
        <AppText variant="profileName">Capa · opcional</AppText>
        <AppText variant="reviewHint" tone="muted">
          {photo
            ? "Sua foto vira a capa da lista. Toque para trocar."
            : "Sem foto, a capa é o primeiro post da lista. A partir de 4 posts, vira uma grade com os 4 primeiros."}
        </AppText>
      </View>
    </View>
  );
}

/**
 * "+" e "Criar lista" (Eatlist). Passo 1, Figma "Nova lista": capa, nome (40) e descrição (150).
 * Passo 2, "Escolher posts": escolhe o que entra e cria. A lista nova abre em seguida.
 */
export function CreateListSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useJambuTheme();
  const create = useCreateList();
  const [step, setStep] = useState<Step>("form");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const close = () => {
    setStep("form");
    setTitle("");
    setDescription("");
    setPhoto(null);
    setFormError(null);
    setSubmitError(null);
    create.reset();
    onClose();
  };
  const next = () => {
    const error = validateListForm({ title, description });
    setFormError(error);
    if (!error) setStep("pick");
  };
  const submit = (selection: PickItem[]) => {
    setSubmitError(null);
    create.mutate(
      {
        title,
        description,
        coverUrl: photo,
        mealIds: selection.filter((item) => item.kind === "meal").map((item) => item.id),
        restaurantIds: selection.filter((item) => item.kind === "restaurant").map((item) => item.id),
      },
      {
        onSuccess: (id) => {
          close();
          pushOnce({ pathname: "/list/[id]", params: { id } });
        },
        onError: () => setSubmitError("Não deu para criar a lista. Tente de novo."),
      },
    );
  };

  const named = title.trim().length > 0;
  return (
    <ListSheet
      visible={visible}
      title={step === "form" ? "Nova lista" : "Escolher posts"}
      subtitle={step === "pick" ? title.trim() : undefined}
      tall={step === "pick"}
      onClose={close}
      onBack={step === "pick" ? () => setStep("form") : undefined}
    >
      {step === "form" ? (
        <View style={styles.form}>
          <CoverPicker photo={photo} onChange={setPhoto} />
          <View style={styles.field}>
            <AppText variant="reviewLabel" tone="muted">
              Nome da lista
            </AppText>
            <View style={[styles.nameBox, { backgroundColor: colors.surface }, formError && { borderColor: colors.error }]}>
              <TextInput
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  setFormError(null);
                }}
                placeholder="Ex.: Brunch de domingo"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Nome da lista"
                maxLength={maxListTitle}
                returnKeyType="next"
                style={[styles.input, { color: colors.ink }]}
              />
              <AppText variant="reviewItemMeta" tone="muted">
                {title.length}/{maxListTitle}
              </AppText>
            </View>
            {formError ? (
              <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite">
                {formError}
              </AppText>
            ) : null}
          </View>
          <View style={styles.field}>
            <AppText variant="reviewLabel" tone="muted">
              Descrição · opcional
            </AppText>
            <View style={[styles.descriptionBox, { backgroundColor: colors.surface }]}>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Ex.: o que une esses lugares"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Descrição da lista"
                maxLength={maxListDescription}
                multiline
                textAlignVertical="top"
                style={[styles.input, styles.multiline, { color: colors.ink }]}
              />
              <AppText variant="reviewItemMeta" tone="muted" style={styles.counter}>
                {description.length}/{maxListDescription}
              </AppText>
            </View>
          </View>
          <Button
            label="Escolher posts"
            onPress={next}
            accessibilityHint={named ? undefined : "Dê um nome à lista primeiro"}
            style={[styles.next, !named && styles.dim]}
          />
        </View>
      ) : (
        <PostPicker mode="create" photo={photo} actionLabel="Criar lista" submitting={create.isPending} error={submitError} onSubmit={submit} />
      )}
    </ListSheet>
  );
}

const styles = StyleSheet.create({
  form: { paddingHorizontal: 20, paddingTop: 16, gap: 24 },
  coverRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  cover: { width: 88, height: 88, borderRadius: 16, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 6 },
  coverEmpty: { borderWidth: 1.5, borderStyle: "dashed" },
  coverSwap: {
    position: "absolute",
    right: 6,
    bottom: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(16,17,16,0.55)",
  },
  coverText: { flex: 1, gap: 4 },
  pressed: { opacity: 0.7 },
  field: { gap: 8 },
  nameBox: {
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "transparent",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  descriptionBox: { height: 96, borderRadius: 16, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28 },
  input: { flex: 1, fontFamily: "Figtree", fontSize: 16, paddingVertical: 0 },
  multiline: { lineHeight: 22 },
  counter: { position: "absolute", right: 16, bottom: 10 },
  next: { marginTop: 16, marginHorizontal: -4 },
  dim: { opacity: 0.4 },
});
