export type Preview = { full: string[]; last: string | null };

const maxLines = 3;

/**
 * Prévia da crítica no feed (Figma "Crítica / duas linhas completas e terceira com acesso").
 * `lines` são as linhas medidas pelo onTextLayout na largura do card.
 * `last` é o texto restante, exibido em uma linha cortada seguida de "Ver crítica".
 */
export function previewLines(lines: readonly string[]): Preview {
  if (lines.length <= maxLines) return { full: [...lines], last: null };
  return {
    full: lines.slice(0, maxLines - 1),
    last: lines.slice(maxLines - 1).join(""),
  };
}
