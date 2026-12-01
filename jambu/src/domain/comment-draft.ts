export type CommentDraft = { canSend: boolean; remaining: number | null };

/** Mesmo limite do repositório (e da API): até 1.000 caracteres, contados sem os espaços das pontas. */
export const commentMaxLength = 1000;
/** O contador só aparece quando faltam 100 ou menos — antes disso é ruído. */
const counterFrom = 100;

/** Se o comentário pode ser enviado e, perto do limite, quantos caracteres faltam (negativo = passou). */
export function commentDraft(text: string): CommentDraft {
  const length = text.trim().length;
  const remaining = commentMaxLength - length;
  return {
    canSend: length > 0 && remaining >= 0,
    remaining: remaining <= counterFrom ? remaining : null,
  };
}
