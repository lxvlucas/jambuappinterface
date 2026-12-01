import type { Comment } from "./jambu";

export type CommentThread = { comment: Comment; replies: Comment[] };

/**
 * Organiza os comentários do post em conversas: os de primeiro nível na ordem em que chegaram,
 * cada um com as suas respostas embaixo (também em ordem). Resposta a uma resposta entra na
 * mesma conversa (um nível só). Uma resposta cujo pai não existe mais vira comentário de
 * primeiro nível, para não sumir.
 */
export function commentThreads(comments: readonly Comment[]): CommentThread[] {
  const byId = new Map(comments.map((comment) => [comment.id, comment]));

  // Sobe pelos pais até a raiz; o limite evita laço se os dados vierem com ciclo.
  const rootOf = (comment: Comment): Comment => {
    let current = comment;
    for (let step = 0; step < comments.length; step++) {
      const parent = current.parentId ? byId.get(current.parentId) : undefined;
      if (!parent) return current;
      current = parent;
    }
    return current;
  };

  const threads: CommentThread[] = [];
  const threadOf = new Map<string, CommentThread>();
  for (const comment of comments) {
    const root = rootOf(comment);
    if (root === comment) {
      const thread = { comment, replies: [] };
      threads.push(thread);
      threadOf.set(comment.id, thread);
    }
  }
  for (const comment of comments) {
    const root = rootOf(comment);
    if (root !== comment) threadOf.get(root.id)?.replies.push(comment);
  }
  return threads;
}
