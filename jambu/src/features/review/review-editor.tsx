import { Image } from "expo-image";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useJambuTheme } from "@/design/theme";
import { maxReview, type Dish, type ReviewDocument } from "@/domain/jambu";
import {
  activeStyles,
  addLink,
  editReview,
  insertDish,
  normalizeUrl,
  reviewSegments,
  toggleReviewStyle,
  type TextSelection,
} from "@/domain/review-document";
import { AppText } from "@/ui/app-text";
import { BottomSheet } from "@/ui/bottom-sheet";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";

type Style = "bold" | "italic";

/**
 * Estado do editor da crítica. Hook (não componente) porque o campo vive dentro da rolagem e a
 * barra precisa ficar fora dela, presa ao teclado — as duas partes dividem este estado.
 */
export function useReviewEditor({ doc, dishes, onChange }: {
  doc: ReviewDocument;
  dishes: readonly Dish[];
  onChange: (doc: ReviewDocument) => void;
}) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [selection, setSelection] = useState<TextSelection>({ start: doc.text.length, end: doc.text.length });
  // Seleção que o app impõe depois de inserir link/prato (o cursor vai para depois do inserido).
  const [forced, setForced] = useState<TextSelection | undefined>(undefined);
  const [typing, setTyping] = useState<Style[]>([]);
  const [focused, setFocused] = useState(false);
  const [sheet, setSheet] = useState<"link" | "dish" | null>(null);

  const active = activeStyles(doc, selection, typing);
  const collapsed = selection.start === selection.end;

  const placeCursor = (cursor: number) => {
    setForced({ start: cursor, end: cursor });
    setSelection({ start: cursor, end: cursor });
    // Volta o foco depois que a folha fecha (o teclado tinha descido).
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const toggle = (style: Style) => {
    if (collapsed) {
      setTyping((current) => (current.includes(style) ? current.filter((s) => s !== style) : [...current, style]));
    } else {
      onChange(toggleReviewStyle(doc, selection, style));
    }
  };

  return {
    inputRef,
    focused,
    input: {
      doc,
      selection: forced,
      onChangeText: (text: string) => onChange(editReview(doc, text, typing)),
      onSelectionChange: (next: TextSelection) => {
        setSelection(next);
        setForced(undefined);
      },
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
    toolbar: {
      bold: active.bold,
      italic: active.italic,
      onBold: () => toggle("bold"),
      onItalic: () => toggle("italic"),
      onLink: () => setSheet("link"),
      onDish: () => setSheet("dish"),
      onDone: () => inputRef.current?.blur(),
      canTagDish: dishes.some((dish) => dish.name.trim()),
    },
    linkSheet: {
      visible: sheet === "link",
      onCancel: () => setSheet(null),
      onAdd: (url: string) => {
        const result = addLink(doc, selection, url);
        onChange(result.doc);
        setSheet(null);
        placeCursor(result.cursor);
      },
    },
    dishSheet: {
      visible: sheet === "dish",
      dishes: dishes.filter((dish) => dish.name.trim()),
      onCancel: () => setSheet(null),
      onPick: (dish: Dish) => {
        const result = insertDish(doc, selection, dish.id, dish.name.trim());
        onChange(result.doc);
        setSheet(null);
        placeCursor(result.cursor);
      },
    },
  };
}

type Editor = ReturnType<typeof useReviewEditor>;

/**
 * Campo da crítica com o texto já formatado (negrito, itálico, link e prato marcado em verde).
 * O TextInput desenha os trechos como filhos <Text>; quem manda no texto é o documento (marcas).
 */
export function ReviewInput({ editor, inputRef, placeholder }: {
  editor: Editor["input"];
  inputRef: Editor["inputRef"];
  placeholder: string;
}) {
  const { colors } = useJambuTheme();
  return (
    <TextInput
      ref={inputRef}
      onChangeText={editor.onChangeText}
      onSelectionChange={(event) => editor.onSelectionChange(event.nativeEvent.selection)}
      selection={editor.selection}
      onFocus={editor.onFocus}
      onBlur={editor.onBlur}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      accessibilityLabel="Crítica"
      multiline
      scrollEnabled={false}
      maxLength={maxReview}
      textAlignVertical="top"
      style={[styles.input, { color: colors.ink }]}
    >
      {reviewSegments(editor.doc).map((segment, index) => {
        const bold = segment.marks.some((mark) => mark.type === "bold");
        const italic = segment.marks.some((mark) => mark.type === "italic");
        const tagged = segment.marks.some((mark) => mark.type === "dish" || mark.type === "link");
        return (
          <Text
            key={`${segment.start}-${index}`}
            style={[bold && styles.bold, italic && styles.italic, tagged && [styles.tag, { color: colors.action }]]}
          >
            {segment.text}
          </Text>
        );
      })}
    </TextInput>
  );
}

function ToolButton({ label, active, onPress, children }: {
  label: string;
  active?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const { colors } = useJambuTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active === undefined ? undefined : { selected: active }}
      style={[styles.tool, active && { backgroundColor: colors.raised }]}
    >
      {children}
    </Pressable>
  );
}

/**
 * Barra acima do teclado (como no Letterboxd): negrito, itálico, link, marcar prato e Concluir.
 * Presa ao teclado (KeyboardStickyView); só aparece com a crítica em foco.
 */
export function ReviewToolbar({ editor }: { editor: Editor["toolbar"] }) {
  const { colors } = useJambuTheme();
  const tone = (on: boolean) => ({ color: on ? colors.ink : colors.muted });
  return (
    <View pointerEvents="box-none" style={styles.toolbarDock}>
      <KeyboardStickyView>
        <View style={[styles.toolbar, { backgroundColor: colors.surface, borderTopColor: colors.line }]}>
          <ToolButton label="Negrito" active={editor.bold} onPress={editor.onBold}>
            <Text style={[styles.glyph, styles.bold, tone(editor.bold)]}>B</Text>
          </ToolButton>
          <ToolButton label="Itálico" active={editor.italic} onPress={editor.onItalic}>
            <Text style={[styles.glyph, styles.italic, tone(editor.italic)]}>I</Text>
          </ToolButton>
          <ToolButton label="Adicionar link" onPress={editor.onLink}>
            <Icon name="link" size={20} color={colors.muted} />
          </ToolButton>
          {editor.canTagDish ? (
            <ToolButton label="Marcar um prato no texto" onPress={editor.onDish}>
              <Text style={[styles.glyph, tone(false)]}>@ Prato</Text>
            </ToolButton>
          ) : null}
          <View style={styles.spacer} />
          <Pressable onPress={editor.onDone} accessibilityRole="button" style={styles.done} hitSlop={8}>
            <AppText variant="reviewAction" tone="action">
              Concluir
            </AppText>
          </Pressable>
        </View>
      </KeyboardStickyView>
    </View>
  );
}

export function LinkSheet({ editor }: { editor: Editor["linkSheet"] }) {
  const { colors } = useJambuTheme();
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const close = () => {
    setValue("");
    setError(false);
    editor.onCancel();
  };
  const add = () => {
    const url = normalizeUrl(value);
    if (!url) {
      setError(true);
      return;
    }
    setValue("");
    setError(false);
    editor.onAdd(url);
  };
  return (
    <BottomSheet visible={editor.visible} title="Adicionar link" onClose={close}>
      <TextInput
        value={value}
        onChangeText={(text) => {
          setValue(text);
          setError(false);
        }}
        placeholder="jambu.app"
        placeholderTextColor={colors.muted}
        accessibilityLabel="Endereço do link"
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="done"
        onSubmitEditing={add}
        style={[styles.field, { color: colors.ink, borderColor: error ? colors.error : colors.line }]}
      />
      {error ? (
        <AppText variant="reviewError" tone="error" accessibilityLiveRegion="polite">
          Digite um endereço de site, como jambu.app.
        </AppText>
      ) : (
        <AppText variant="reviewItemMeta" tone="muted">
          Com um trecho selecionado, ele vira o link. Sem seleção, entra o próprio endereço.
        </AppText>
      )}
      <View style={styles.sheetActions}>
        <Button label="Cancelar" variant="outline" onPress={close} style={styles.flex} />
        <Button label="Adicionar" onPress={add} style={styles.flex} />
      </View>
    </BottomSheet>
  );
}

export function DishSheet({ editor }: { editor: Editor["dishSheet"] }) {
  const { colors } = useJambuTheme();
  return (
    <BottomSheet visible={editor.visible} title="Marcar prato" onClose={editor.onCancel}>
      <AppText variant="reviewItemMeta" tone="muted">
        O nome entra no texto; no post, tocar nele abre a foto do prato.
      </AppText>
      <FlatList
        data={editor.dishes}
        keyExtractor={(dish) => dish.id}
        style={styles.dishList}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => editor.onPick(item)}
            accessibilityRole="button"
            accessibilityLabel={`Marcar ${item.name}`}
            style={({ pressed }) => [styles.dishRow, pressed && { backgroundColor: colors.raised }]}
          >
            <Image source={{ uri: item.imageUrl }} contentFit="cover" style={styles.dishThumb} accessible={false} />
            <AppText variant="reviewItem" numberOfLines={1} style={styles.flex}>
              {item.name}
            </AppText>
          </Pressable>
        )}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 160, paddingHorizontal: 20, paddingTop: 0, fontFamily: "Figtree", fontSize: 16, lineHeight: 24 },
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  tag: { textDecorationLine: "underline" },
  toolbarDock: { position: "absolute", left: 0, right: 0, bottom: 0 },
  toolbar: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tool: { minWidth: 44, height: 40, paddingHorizontal: 10, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  glyph: { fontFamily: "Figtree", fontSize: 17, fontWeight: "600" },
  spacer: { flex: 1 },
  done: { minHeight: 44, paddingHorizontal: 8, justifyContent: "center" },
  field: { height: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 16, fontFamily: "Figtree", fontSize: 16 },
  sheetActions: { flexDirection: "row", gap: 12, marginTop: 4 },
  flex: { flex: 1 },
  dishList: { maxHeight: 320 },
  dishRow: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4, borderRadius: 12 },
  dishThumb: { width: 40, height: 40, borderRadius: 8 },
});
