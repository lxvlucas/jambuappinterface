import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDraftRestaurant, usePublishMeal } from "@/data/review-queries";
import { useJambuTheme } from "@/design/theme";
import { OverallGauge } from "@/features/meal/overall-gauge";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { GlassSurface } from "@/ui/glass/glass-surface";
import { Icon } from "@/ui/icon";
import { pushOnce } from "@/ui/navigate";
import { showToast } from "@/ui/toast";
import { canPublish, remainingSlots } from "./draft";
import { DishRow } from "./dish-row";
import { PhotoSourceSheet } from "./photo-source-sheet";
import { explicacaoDaApi, motivoErroPublicar } from "./publish-error";
import { DishSheet, LinkSheet, ReviewInput, ReviewToolbar, useReviewEditor } from "./review-editor";
import { useReviewDraft } from "./review-draft-context";
import { ReviewGlow } from "./review-glow";
import { dishCountLabel, draftAverage } from "./summary";

/** Passo final: "Sua avaliação" — restaurante, pratos, crítica e compartilhar (Figma A). */
export function SummaryScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const { draft, dispatch } = useReviewDraft();
  const restaurant = useDraftRestaurant(draft.restaurantId);
  const publish = usePublishMeal();
  const check = canPublish(draft);
  // Crítica com marcas (negrito, itálico, link, prato). Cada tecla passa pelo editReview, que
  // mantém as marcas no lugar — antes, mandar só o texto apagava todas.
  const editor = useReviewEditor({
    doc: { text: draft.review, marks: draft.reviewMarks ?? [] },
    dishes: draft.dishes,
    onChange: (doc) => dispatch({ type: "review", text: doc.text, marks: doc.marks }),
  });
  const photos = draft.dishes.length;
  // "Adicionar prato" abre "Foto do prato" aqui mesmo; o último prato novo volta para esta tela.
  const [sourceOpen, setSourceOpen] = useState(false);
  const closeSource = useCallback(() => setSourceOpen(false), []);

  const share = () => {
    if (!check.ok || publish.isPending) return;
    publish.mutate(draft, {
      onSuccess: () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        // Fecha o fluxo inteiro e volta para o feed; o aviso aparece lá (o post já está no topo).
        router.dismissTo("/");
        showToast({ message: "Post publicado!", tone: "success" });
      },
      onError: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ReviewGlow />
      <Enter index={0} style={[styles.header, { paddingTop: insets.top + 7 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
          <Icon name="back" size={24} color={colors.ink} />
        </Pressable>
        <AppText variant="reviewDishTitle" accessibilityRole="header">
          Sua avaliação
        </AppText>
      </Enter>

      <KeyboardAwareScrollView
        // Respiro acima do teclado + a barra de formatação (48).
        bottomOffset={32 + 48}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Enter index={1} style={styles.restaurant}>
          <View style={styles.restaurantText}>
            <AppText variant="reviewRestaurant" numberOfLines={1}>
              {restaurant?.name ?? " "}
            </AppText>
            <AppText variant="reviewItemMeta" tone="muted" numberOfLines={1}>
              {restaurant?.location ?? " "}
            </AppText>
          </View>
          <OverallGauge rating={draftAverage(draft.dishes)} />
        </Enter>

        <Enter index={2} style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText variant="reviewStep">Pratos</AppText>
            <AppText variant="reviewItemMeta" tone="muted">
              {dishCountLabel(photos)}
            </AppText>
          </View>
          <DishRow
            dishes={draft.dishes}
            choiceDishId={draft.choiceDishId}
            onEdit={(id) => pushOnce({ pathname: "/review/dish", params: { id, mode: "edit" } })}
            onMove={(from, to) => dispatch({ type: "move", from, to })}
            onAdd={remainingSlots(draft) > 0 ? () => setSourceOpen(true) : undefined}
          />
        </Enter>

        <Enter index={3} style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText variant="reviewStep">Crítica</AppText>
            <AppText variant="reviewTiny" tone="muted">
              Obrigatório
            </AppText>
          </View>
          <ReviewInput editor={editor.input} inputRef={editor.inputRef} placeholder="Escreva aqui sua crítica" />
        </Enter>
      </KeyboardAwareScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <View pointerEvents="none" style={[styles.footerFade, { backgroundImage: `linear-gradient(to bottom, ${colors.background}00, ${colors.background})` }]} />
        {publish.isError && !publish.isPending ? (
          <GlassSurface variant="frost" style={styles.error}>
            <Icon name="no-network" size={20} color={colors.ink} />
            <View style={styles.errorText}>
              <AppText variant="reviewHint">
                Não deu para publicar.{"\n"}
                {explicacaoDaApi(publish.error) ?? "Sua avaliação continua aqui."}
              </AppText>
              <AppText variant="reviewItemMeta" tone="muted" numberOfLines={2}>
                {motivoErroPublicar(publish.error)}
              </AppText>
            </View>
            <Pressable onPress={share} accessibilityRole="button" hitSlop={12}>
              <AppText variant="reviewAction" tone="action">
                Tentar de novo
              </AppText>
            </Pressable>
          </GlassSurface>
        ) : (
          // Figma: desabilitado sempre explica o motivo perto do botão.
          <AppText variant="reviewItemMeta" tone="muted" accessibilityLiveRegion="polite" style={styles.reason}>
            {publish.isPending
              ? `Enviando ${photos} ${photos === 1 ? "foto" : "fotos"}…`
              : check.ok
                ? " "
                : check.reason}
          </AppText>
        )}
        <Button
          label={publish.isPending ? "Publicando…" : "Compartilhar avaliação"}
          onPress={share}
          loading={publish.isPending}
          disabled={!check.ok}
        />
      </View>
      {editor.focused ? <ReviewToolbar editor={editor.toolbar} /> : null}
      <LinkSheet editor={editor.linkSheet} />
      <DishSheet editor={editor.dishSheet} />
      <PhotoSourceSheet visible={sourceOpen} onClose={closeSource} onLeave={closeSource} returnTo="summary" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 2, paddingLeft: 2, paddingRight: 20 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  content: { paddingTop: 7, paddingBottom: 24, gap: 16 },
  restaurant: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20 },
  restaurantText: { flex: 1, gap: 2 },
  section: { gap: 8 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 },
  footer: { paddingHorizontal: 20, gap: 8 },
  footerFade: { position: "absolute", left: 0, right: 0, top: -32, height: 32 },
  reason: { textAlign: "center" },
  error: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10 },
  errorText: { flex: 1, gap: 2 },
});
