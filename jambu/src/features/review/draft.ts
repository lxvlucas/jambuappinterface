import { randomUUID } from "expo-crypto";
import { maxDishes, validateReview, type Dish, type PhotoSize, type ReviewDraft, type ReviewMark } from "@/domain/jambu";
import { isPending } from "./dish-sequence";

export { maxDishes };

export const emptyDraft: ReviewDraft = {
  restaurantId: "",
  dishes: [],
  review: "",
  choiceDishId: null,
};

/** Foto escolhida na galeria, na câmera ou no seletor do sistema. Tamanho null = desconhecido. */
export type PickedPhoto = { uri: string; width: number | null; height: number | null };

export type DraftAction =
  | { type: "restaurant"; id: string }
  | { type: "dish"; dish: Dish }
  | { type: "save-dish"; dish: Dish; choice: boolean }
  /** Fotos do seletor do sistema ou da câmera: trocam os pratos vazios; cada uma vira um prato vazio, na ordem. */
  | { type: "photos"; photos: readonly PickedPhoto[]; makeId?: () => string }
  /** Foto cortada/girada na tela do prato: troca a foto do mesmo prato. */
  | { type: "replace-photo"; from: string; photo: PickedPhoto }
  /** Alça de arrastar: leva o prato da posição `from` para `to`. */
  | { type: "move"; from: number; to: number }
  | { type: "remove"; id: string }
  | { type: "choice"; id: string | null }
  | { type: "review"; text: string; marks?: ReviewMark[] };

/** Quantas fotos ainda cabem (uma por prato). */
export const remainingSlots = (draft: ReviewDraft) => Math.max(0, maxDishes - draft.dishes.length);

/** Vagas para uma escolha nova de fotos: os pratos ainda vazios serão trocados por ela. */
export const pickSlots = (draft: ReviewDraft) =>
  Math.max(0, maxDishes - draft.dishes.filter((dish) => !isPending(dish)).length);

export function draftReducer(draft: ReviewDraft, action: DraftAction): ReviewDraft {
  switch (action.type) {
    case "restaurant":
      return { ...draft, restaurantId: action.id };
    case "dish":
      return {
        ...draft,
        dishes: draft.dishes.some((dish) => dish.id === action.dish.id)
          ? draft.dishes.map((dish) => (dish.id === action.dish.id ? action.dish : dish))
          : [...draft.dishes, action.dish],
      };
    case "save-dish": {
      const updated = draftReducer(draft, { type: "dish", dish: action.dish });
      return {
        ...updated,
        choiceDishId: action.choice
          ? action.dish.id
          : draft.choiceDishId === action.dish.id
            ? null
            : draft.choiceDishId,
      };
    }
    case "photos": {
      // Uma escolha nova substitui os pratos ainda vazios: são de uma escolha abandonada (voltou da
      // tela do prato). O seletor do sistema devolve cópias com URI nova, então comparar URI não basta.
      const kept = draft.dishes.filter((dish) => !isPending(dish));
      const base = {
        ...draft,
        dishes: kept,
        choiceDishId: kept.some((dish) => dish.id === draft.choiceDishId) ? draft.choiceDishId : null,
      };
      const existing = new Set(kept.map((dish) => dish.imageUrl));
      const added = action.photos
        .filter((photo) => !existing.has(photo.uri))
        .slice(0, remainingSlots(base))
        .map((photo) => createDish(photo.uri, action.makeId, sizeOf(photo)));
      return { ...base, dishes: [...kept, ...added] };
    }
    case "replace-photo": {
      if (!draft.dishes.some((dish) => dish.imageUrl === action.from)) return draft;
      const size = sizeOf(action.photo);
      return {
        ...draft,
        dishes: draft.dishes.map((dish) => {
          if (dish.imageUrl !== action.from) return dish;
          const { photo: _old, ...rest } = dish;
          return size ? { ...rest, imageUrl: action.photo.uri, photo: size } : { ...rest, imageUrl: action.photo.uri };
        }),
      };
    }
    case "move": {
      const { from, to } = action;
      const last = draft.dishes.length - 1;
      if (from < 0 || to < 0 || from > last || to > last || from === to) return draft;
      const dishes = [...draft.dishes];
      const [moved] = dishes.splice(from, 1);
      dishes.splice(to, 0, moved);
      return { ...draft, dishes };
    }
    case "remove":
      return {
        ...draft,
        dishes: draft.dishes.filter((dish) => dish.id !== action.id),
        choiceDishId: draft.choiceDishId === action.id ? null : draft.choiceDishId,
      };
    case "choice":
      return { ...draft, choiceDishId: action.id };
    case "review":
      return { ...draft, review: action.text, reviewMarks: action.marks ?? [] };
  }
}

/** Tamanho só quando os dois lados são conhecidos e positivos. */
const sizeOf = ({ width, height }: PickedPhoto): PhotoSize | undefined =>
  width && height && width > 0 && height > 0 ? { width, height } : undefined;

/** Prato vazio para uma foto. O id é UUID v4: é o que a API espera em DishRequest.id. */
export function createDish(imageUrl: string, makeId: () => string = randomUUID, photo?: PhotoSize): Dish {
  const dish: Dish = { id: makeId(), name: "", imageUrl, price: null, rating: 0 };
  return photo ? { ...dish, photo } : dish;
}

export type PublishCheck = { ok: true } | { ok: false; reason: string };

/** Pode compartilhar? Quando não, o motivo vai acima do botão desabilitado (Figma). */
export function canPublish(draft: ReviewDraft): PublishCheck {
  const reason = validateReview(draft);
  return reason === null ? { ok: true } : { ok: false, reason };
}
