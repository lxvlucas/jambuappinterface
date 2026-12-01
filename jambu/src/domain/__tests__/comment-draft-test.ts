import { commentDraft } from "@/domain/comment-draft";

describe("commentDraft", () => {
  it.each(["", "   ", "\n\t "])("vazio ou só espaços (%j) não envia", (text) => {
    expect(commentDraft(text).canSend).toBe(false);
  });

  it("um texto curto envia, sem contador", () => {
    expect(commentDraft("Que delícia")).toEqual({ canSend: true, remaining: null });
  });

  it("perto do limite de 1.000, mostra quantos faltam", () => {
    expect(commentDraft("a".repeat(950))).toEqual({ canSend: true, remaining: 50 });
    expect(commentDraft("a".repeat(900))).toEqual({ canSend: true, remaining: 100 });
    expect(commentDraft("a".repeat(899)).remaining).toBeNull();
  });

  it("passou de 1.000, não envia e mostra quanto passou", () => {
    expect(commentDraft("a".repeat(1003))).toEqual({ canSend: false, remaining: -3 });
  });

  it("espaços nas pontas não contam (o repositório apara antes de salvar)", () => {
    expect(commentDraft(`  ${"a".repeat(1000)}  `)).toEqual({ canSend: true, remaining: 0 });
  });
});
