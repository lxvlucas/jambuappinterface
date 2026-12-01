// Regras das listas da Eatlist (Figma "Listas · criar lista e escolher posts").

/** Um item escolhido para a lista: um post (meal) ou um restaurante. */
export type PickItem = { kind: "meal" | "restaurant"; id: string };

const same = (a: PickItem, b: PickItem) => a.kind === b.kind && a.id === b.id;

/** Toque num item: entra no fim da seleção ou sai dela (os seguintes sobem um número). */
export function toggleSelection(selection: readonly PickItem[], item: PickItem): PickItem[] {
  return selection.some((picked) => same(picked, item))
    ? selection.filter((picked) => !same(picked, item))
    : [...selection, item];
}

/** Número do selo verde (1, 2, 3…) ou null se o item não está escolhido. */
export function selectionNumber(selection: readonly PickItem[], item: PickItem): number | null {
  const index = selection.findIndex((picked) => same(picked, item));
  return index < 0 ? null : index + 1;
}

export type ListCover = { kind: "photo"; url: string } | { kind: "grid"; urls: string[] } | { kind: "empty" };

/**
 * Capa da lista: a foto escolhida; senão a capa da primeira meal; a partir de 4 meals,
 * grade com as 4 primeiras. Restaurantes só entram quando a lista não tem meal com foto.
 * `meals`/`restaurants` são as fotos de capa de cada item, na ordem da lista.
 */
export function listCover(input: { photo: string | null; meals: readonly string[]; restaurants: readonly string[] }): ListCover {
  if (input.photo) return { kind: "photo", url: input.photo };
  if (input.meals.length >= 4) return { kind: "grid", urls: input.meals.slice(0, 4) };
  const first = input.meals[0] ?? input.restaurants[0];
  return first ? { kind: "photo", url: first } : { kind: "empty" };
}

/** Textos da barra fixa do seletor: quantos itens e o que acontece com eles. */
export function pickerSummary(
  selection: readonly PickItem[],
  options: { mode: "create" | "add"; photo: boolean },
): { title: string; hint: string } {
  const count = selection.length;
  const title = count === 0 ? "Nenhum selecionado" : count === 1 ? "1 selecionado" : `${count} selecionados`;
  if (options.mode === "add") {
    const hint = count === 0 ? "Escolha o que entra na lista" : count === 1 ? "Entra no fim da lista" : "Entram no fim da lista";
    return { title, hint };
  }
  if (count === 0) return { title, hint: "Dá para adicionar depois" };
  if (options.photo) return { title, hint: "Capa: sua foto" };
  const meals = selection.filter((item) => item.kind === "meal").length;
  if (meals >= 4) return { title, hint: "Capa: grade com os 4 primeiros posts" };
  return { title, hint: meals > 0 ? "Capa: o primeiro post" : "Capa: o primeiro restaurante" };
}

export const maxListTitle = 40;
export const maxListDescription = 150;

/** Nome obrigatório (até 40) e descrição opcional (até 150), contados sem os espaços das pontas. */
export function validateListForm(form: { title: string; description: string }): string | null {
  const title = form.title.trim();
  if (!title) return "Dê um nome à lista.";
  if (title.length > maxListTitle) return `O nome tem até ${maxListTitle} caracteres.`;
  if (form.description.trim().length > maxListDescription) return `A descrição tem até ${maxListDescription} caracteres.`;
  return null;
}
