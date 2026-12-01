import { commentThreads } from "@/domain/comment-threads";
import type { Comment } from "@/domain/jambu";

const comment = (id: string, parentId: string | null = null): Comment => ({
  id,
  name: id,
  username: `@${id}`,
  avatarUrl: "",
  text: `texto ${id}`,
  timeAgo: "1h",
  parentId,
});

describe("commentThreads", () => {
  it("comentários de primeiro nível ficam na ordem em que chegaram", () => {
    const threads = commentThreads([comment("a"), comment("b"), comment("c")]);
    expect(threads.map((thread) => thread.comment.id)).toEqual(["a", "b", "c"]);
  });

  it("respostas ficam embaixo do comentário pai, na ordem em que chegaram", () => {
    const threads = commentThreads([
      comment("a"),
      comment("b"),
      comment("a1", "a"),
      comment("c"),
      comment("a2", "a"),
    ]);
    expect(threads.map((thread) => [thread.comment.id, thread.replies.map((r) => r.id)])).toEqual([
      ["a", ["a1", "a2"]],
      ["b", []],
      ["c", []],
    ]);
  });

  it("resposta a uma resposta entra na mesma conversa (um nível só, como no Instagram)", () => {
    const threads = commentThreads([comment("a"), comment("a1", "a"), comment("a1a", "a1")]);
    expect(threads).toHaveLength(1);
    expect(threads[0]!.replies.map((reply) => reply.id)).toEqual(["a1", "a1a"]);
  });

  it("resposta cujo pai não existe mais não some: vira comentário de primeiro nível", () => {
    const threads = commentThreads([comment("a"), comment("x1", "apagado")]);
    expect(threads.map((thread) => thread.comment.id)).toEqual(["a", "x1"]);
  });
});
