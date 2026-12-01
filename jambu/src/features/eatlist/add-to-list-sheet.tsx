import { useState } from "react";
import { useAddToList, type ListDetail } from "@/data/eatlist-queries";
import type { PickItem } from "@/domain/lists";
import { ListSheet } from "./list-sheet";
import { PostPicker } from "./post-picker";

/** Figma "Adicionar à lista · reuso": o seletor de posts, com os itens entrando no fim da lista. */
export function AddToListSheet({ detail, visible, onClose }: { detail: ListDetail; visible: boolean; onClose: () => void }) {
  const add = useAddToList(detail.collection.id);
  const [error, setError] = useState<string | null>(null);
  const count = detail.meals.length + detail.restaurants.length;
  const already: PickItem[] = [
    ...detail.meals.map((meal) => ({ kind: "meal" as const, id: meal.id })),
    ...detail.restaurants.map((row) => ({ kind: "restaurant" as const, id: row.restaurant.id })),
  ];
  const close = () => {
    setError(null);
    add.reset();
    onClose();
  };
  const submit = (selection: PickItem[]) => {
    setError(null);
    add.mutate(
      {
        mealIds: selection.filter((item) => item.kind === "meal").map((item) => item.id),
        restaurantIds: selection.filter((item) => item.kind === "restaurant").map((item) => item.id),
      },
      { onSuccess: close, onError: () => setError("Não deu para adicionar. Tente de novo.") },
    );
  };
  return (
    <ListSheet
      visible={visible}
      title="Adicionar à lista"
      subtitle={`${detail.collection.title} · ${count} ${count === 1 ? "item" : "itens"}`}
      tall
      onClose={close}
    >
      {/* Montado só aberto: cada abertura começa sem nada escolhido. */}
      {visible ? (
        <PostPicker
          mode="add"
          targetCover={detail.cover}
          already={already}
          actionLabel="Adicionar"
          submitting={add.isPending}
          error={error}
          onSubmit={submit}
        />
      ) : null}
    </ListSheet>
  );
}
