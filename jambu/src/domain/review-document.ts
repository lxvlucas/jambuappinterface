import type { ReviewDocument, ReviewMark } from "./jambu";
export type TextSelection = { start: number; end: number };
export const safeExternalUrl = (value: string): string | null => {
  try {
    const url = new URL(value);
    // Decisão 8 (01/12): só https, como a API.
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
};
export function normalizeMarks(
  text: string,
  marks: ReviewMark[] = [],
  dishIds?: string[],
): ReviewMark[] {
  const valid = marks.filter(
    (mark) =>
      Number.isInteger(mark.start) &&
      Number.isInteger(mark.end) &&
      mark.start >= 0 &&
      mark.end <= text.length &&
      mark.end > mark.start &&
      (mark.type !== "link" || !!safeExternalUrl(mark.url)) &&
      (mark.type !== "dish" || !dishIds || dishIds.includes(mark.dishId)),
  );
  const result = valid.filter(mark => mark.type !== "bold" && mark.type !== "italic");
  for (const type of ["bold", "italic"] as const) {
    const ranges = valid.filter(mark => mark.type === type).sort((a,b) => a.start - b.start);
    let previous: ReviewMark | undefined;
    for (const range of ranges) {
      if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
      else { previous = {...range}; result.push(previous); }
    }
  }
  return result.sort((a,b) => a.start - b.start || a.end - b.end);
}
/** UTF-16 offsets match native TextInput and browser selections. Atomic links break when edited. */
export function replaceReviewRange(
  doc: ReviewDocument,
  selection: TextSelection,
  inserted: string,
  additions: ReviewMark[] = [],
): ReviewDocument {
  const start = Math.max(0, Math.min(doc.text.length, selection.start));
  const end = Math.max(start, Math.min(doc.text.length, selection.end));
  const delta = inserted.length - (end - start);
  const marks: ReviewMark[] = [];
  for (const mark of doc.marks) {
    if (mark.end <= start) marks.push(mark);
    else if (mark.start >= end)
      marks.push({ ...mark, start: mark.start + delta, end: mark.end + delta });
    else if (mark.type === "bold" || mark.type === "italic") {
      const next = {
        ...mark,
        start: Math.min(mark.start, start),
        end: mark.end >= end ? mark.end + delta : start + inserted.length,
      };
      if (next.end > next.start) marks.push(next);
    }
  }
  const text = doc.text.slice(0, start) + inserted + doc.text.slice(end);
  return { text, marks: normalizeMarks(text, [...marks, ...additions]) };
}
export function editReview(
  doc: ReviewDocument,
  text: string,
  active: ("bold" | "italic")[] = [],
): ReviewDocument {
  let start = 0;
  while (
    start < doc.text.length &&
    start < text.length &&
    doc.text[start] === text[start]
  )
    start++;
  let end = doc.text.length,
    nextEnd = text.length;
  while (
    end > start &&
    nextEnd > start &&
    doc.text[end - 1] === text[nextEnd - 1]
  ) {
    end--;
    nextEnd--;
  }
  return replaceReviewRange(
    doc,
    { start, end },
    text.slice(start, nextEnd),
    active.map((type) => ({ type, start, end: nextEnd })),
  );
}
export function toggleReviewStyle(
  doc: ReviewDocument,
  selection: TextSelection,
  type: "bold" | "italic",
): ReviewDocument {
  if (selection.start === selection.end) return doc;
  const existing = doc.marks.some(
    (mark) =>
      mark.type === type &&
      mark.start <= selection.start &&
      mark.end >= selection.end,
  );
  if (!existing)
    return { ...doc, marks: [...doc.marks, { ...selection, type }] };
  return {
    ...doc,
    marks: doc.marks.flatMap<ReviewMark>((mark) => {
      if (
        mark.type !== type ||
        mark.end <= selection.start ||
        mark.start >= selection.end
      )
        return [mark];
      const pieces: ReviewMark[] = [];
      if (mark.start < selection.start)
        pieces.push({ ...mark, end: selection.start });
      if (mark.end > selection.end)
        pieces.push({ ...mark, start: selection.end });
      return pieces;
    }),
  };
}
export function reviewSegments(doc: ReviewDocument) {
  const marks = normalizeMarks(doc.text, doc.marks);
  const edges = [
    ...new Set([
      0,
      doc.text.length,
      ...marks.flatMap((mark) => [mark.start, mark.end]),
    ]),
  ].sort((a, b) => a - b);
  return edges
    .slice(0, -1)
    .map((start, index) => ({
      start,
      text: doc.text.slice(start, edges[index + 1]),
      marks: marks.filter(
        (mark) => mark.start <= start && mark.end >= edges[index + 1],
      ),
    }));
}

// ── Editor da crítica (barra acima do teclado) ─────────────────────────────

/** O que acende na barra: estilo cobrindo toda a seleção; com o cursor parado, o de digitação. */
export function activeStyles(
  doc: ReviewDocument,
  selection: TextSelection,
  typing: readonly ("bold" | "italic")[],
): { bold: boolean; italic: boolean } {
  if (selection.start === selection.end) {
    return { bold: typing.includes("bold"), italic: typing.includes("italic") };
  }
  const marks = normalizeMarks(doc.text, doc.marks);
  const covers = (type: "bold" | "italic") =>
    marks.some((mark) => mark.type === type && mark.start <= selection.start && mark.end >= selection.end);
  return { bold: covers("bold"), italic: covers("italic") };
}

const webAddress = /^https:\/\/[^\s/?#@]+\.[^\s/?#@]+(?:[/?#]\S*)?$/i;
/** Tamanho máximo de link aceito pela API (MarcaReview.TAMANHO_MAXIMO_LINK). */
export const maxLinkLength = 2048;

/**
 * Endereço digitado no link → URL https ou null. Aceita sem protocolo ("jambu.app" vira
 * https://jambu.app/). Só https, como a API (decisão 8 de 01/12): http é recusado, não convertido.
 * Valida aqui mesmo: o URL do React Native não recusa endereço nenhum.
 */
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const url = hasScheme ? trimmed : `https://${trimmed}`;
  if (!webAddress.test(url)) return null;
  const afterScheme = url.slice(url.indexOf("://") + 3);
  const normalized = /[/?#]/.test(afterScheme) ? url : `${url}/`;
  return normalized.length <= maxLinkLength ? normalized : null;
}

/** Motivo mostrado no campo de link quando o endereço é recusado (null = aceito). */
export function linkError(input: string): string | null {
  if (normalizeUrl(input)) return null;
  return /^\s*http:\/\//i.test(input)
    ? "Use um link que comece com https://."
    : "Digite um endereço de site, como jambu.app.";
}

/** Texto visível de um link sem seleção: o endereço sem protocolo nem barra final. */
const linkLabel = (url: string) => url.replace(/^https?:\/\//i, "").replace(/\/$/, "");

/**
 * Link na crítica. Com seleção, o trecho vira link (troca um link que já estivesse ali); sem
 * seleção, entra o próprio endereço como texto do link. `cursor`: onde o cursor deve ficar.
 */
export function addLink(
  doc: ReviewDocument,
  selection: TextSelection,
  url: string,
): { doc: ReviewDocument; cursor: number } {
  if (selection.start === selection.end) {
    const label = linkLabel(url);
    const end = selection.start + label.length;
    return {
      doc: replaceReviewRange(doc, selection, label, [{ type: "link", url, start: selection.start, end }]),
      cursor: end,
    };
  }
  const kept = doc.marks.filter(
    (mark) => mark.type !== "link" || mark.end <= selection.start || mark.start >= selection.end,
  );
  return {
    doc: { ...doc, marks: normalizeMarks(doc.text, [...kept, { type: "link", url, ...selection }]) },
    cursor: selection.end,
  };
}

/** Marca um prato: o nome dele entra no cursor (ou no lugar da seleção) como menção tocável. */
export function insertDish(
  doc: ReviewDocument,
  selection: TextSelection,
  dishId: string,
  name: string,
): { doc: ReviewDocument; cursor: number } {
  const end = selection.start + name.length;
  return {
    doc: replaceReviewRange(doc, selection, name, [{ type: "dish", dishId, start: selection.start, end }]),
    cursor: end,
  };
}
