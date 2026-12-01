// Reordenar os pratos arrastando pela alça (Figma "Mover prato"). Tudo 'worklet': roda a cada frame
// do arraste, na UI thread. Cards de larguras diferentes (pela foto), lado a lado com um vão.

type Widths = Record<string, number>;

/** Posição (borda esquerda) do card `id` na ordem `order`. */
export function slotLeft(order: readonly string[], id: string, widths: Widths, gap: number): number {
  "worklet";
  let left = 0;
  for (const current of order) {
    if (current === id) return left;
    left += (widths[current] ?? 0) + gap;
  }
  return left;
}

/**
 * Nova ordem com o card `activeId` arrastado até ter o centro em `center`: ele entra depois de todos
 * os outros cujo centro (na fileira sem ele) ficou para trás. Sem mudança, devolve o mesmo array.
 */
export function orderForDrag(
  order: readonly string[],
  activeId: string,
  center: number,
  widths: Widths,
  gap: number,
): readonly string[] {
  "worklet";
  const others = order.filter((id) => id !== activeId);
  let index = 0;
  let left = 0;
  for (const id of others) {
    const width = widths[id] ?? 0;
    if (left + width / 2 < center) index += 1;
    left += width + gap;
  }
  if (order.indexOf(activeId) === index) return order;
  return [...others.slice(0, index), activeId, ...others.slice(index)];
}

/** De onde para onde o card foi (a ação "move" do rascunho), ou null se não saiu do lugar. */
export function moveOf(before: readonly string[], after: readonly string[], id: string): { from: number; to: number } | null {
  "worklet";
  const from = before.indexOf(id);
  const to = after.indexOf(id);
  return from === to || from < 0 || to < 0 ? null : { from, to };
}
