import {
  activeStyles,
  addLink,
  editReview,
  insertDish,
  linkError,
  normalizeUrl,
  replaceReviewRange,
  reviewSegments,
  safeExternalUrl,
  toggleReviewStyle,
} from "@/domain/review-document";
import type { ReviewDocument } from "@/domain/jambu";

const textDoc: ReviewDocument = {
  text: "Antes Pizza depois",
  marks: [{ type: "dish", dishId: "pizza-id", start: 6, end: 11 }],
};

describe("replaceReviewRange", () => {
  it("desloca as marcas quando o texto entra antes delas", () => {
    const prefixed = replaceReviewRange(textDoc, { start: 0, end: 0 }, "Oi ");
    expect(prefixed.text).toBe("Oi Antes Pizza depois");
    expect(prefixed.marks).toEqual([
      { type: "dish", dishId: "pizza-id", start: 9, end: 14 },
    ]);
  });

  it("remove a citação editada por dentro, sem apontar para outro prato", () => {
    expect(replaceReviewRange(textDoc, { start: 8, end: 9 }, "x").marks).toHaveLength(0);
  });

  it("insere uma citação no cursor", () => {
    const inserted = replaceReviewRange(
      { text: "A  ficou boa", marks: [] },
      { start: 2, end: 2 },
      "Pizza",
      [{ type: "dish", dishId: "pizza-id", start: 2, end: 7 }],
    );
    expect(inserted.text).toBe("A Pizza ficou boa");
  });
});

describe("toggleReviewStyle", () => {
  it("sobrepõe negrito a uma citação e depois retira", () => {
    const inserted: ReviewDocument = {
      text: "A Pizza ficou boa",
      marks: [{ type: "dish", dishId: "pizza-id", start: 2, end: 7 }],
    };
    const bold = toggleReviewStyle(inserted, { start: 0, end: 7 }, "bold");
    const pizza = reviewSegments(bold).find((s) => s.text === "Pizza");
    expect(pizza?.marks.some((m) => m.type === "bold")).toBe(true);
    expect(pizza?.marks.some((m) => m.type === "dish")).toBe(true);

    const unbold = toggleReviewStyle(bold, { start: 2, end: 7 }, "bold");
    const plain = reviewSegments(unbold).find((s) => s.text === "Pizza");
    expect(plain?.marks.some((m) => m.type === "bold")).toBe(false);
  });
});

describe("safeExternalUrl", () => {
  it("só aceita http(s)", () => {
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(safeExternalUrl("data:text/html,test")).toBeNull();
    expect(safeExternalUrl("https://example.com/prato")).toBe("https://example.com/prato");
    // Decisão 8 (01/12): a API só aceita https; http não vira link clicável.
    expect(safeExternalUrl("http://example.com/prato")).toBeNull();
  });
});

describe("editReview", () => {
  it("aplica o estilo ativo ao texto digitado no fim", () => {
    expect(editReview({ text: "Oi ", marks: [] }, "Oi gostoso", ["italic"]).marks[0]?.start).toBe(3);
  });
});

// Editor da crítica (barra acima do teclado: B, I, link, marcar prato).
describe("activeStyles · o que acende na barra", () => {
  const doc: ReviewDocument = { text: "muito bom mesmo", marks: [{ type: "bold", start: 0, end: 9 }] };

  it("seleção toda em negrito: B aceso", () => {
    expect(activeStyles(doc, { start: 0, end: 5 }, [])).toEqual({ bold: true, italic: false });
  });

  it("seleção só metade em negrito: apagado", () => {
    expect(activeStyles(doc, { start: 6, end: 15 }, [])).toEqual({ bold: false, italic: false });
  });

  it("cursor parado: vale o estilo de digitação escolhido", () => {
    expect(activeStyles(doc, { start: 15, end: 15 }, ["italic"])).toEqual({ bold: false, italic: true });
  });
});

describe("normalizeUrl · endereço digitado no link", () => {
  it.each([
    ["jambu.app", "https://jambu.app/"],
    ["www.instagram.com/jambu", "https://www.instagram.com/jambu"],
    ["https://jambu.app/restaurante", "https://jambu.app/restaurante"],
    ["  https://exemplo.com  ", "https://exemplo.com/"],
  ])("%s → %s", (input, url) => {
    expect(normalizeUrl(input)).toBe(url);
  });

  // Decisão 8 (01/12): só https (a API recusa http), com host, sem usuário/senha e até 2.048 caracteres.
  it.each(["", "   ", "javascript:alert(1)", "ftp://arquivo", "não é link", "http://exemplo.com", "https://user:senha@jambu.app",
    `https://jambu.app/${"a".repeat(2040)}`])("recusa %p", (input) => {
    expect(normalizeUrl(input)).toBeNull();
  });
});

describe("addLink", () => {
  it("com texto selecionado: o trecho vira link", () => {
    const result = addLink({ text: "veja o cardápio aqui", marks: [] }, { start: 7, end: 15 }, "https://jambu.app/");
    expect(result.doc.marks).toEqual([{ type: "link", url: "https://jambu.app/", start: 7, end: 15 }]);
    expect(result.cursor).toBe(15);
  });

  it("sem seleção: entra o próprio endereço, já como link, no cursor", () => {
    const result = addLink({ text: "site: ", marks: [] }, { start: 6, end: 6 }, "https://jambu.app/");
    expect(result.doc.text).toBe("site: jambu.app");
    expect(result.doc.marks).toEqual([{ type: "link", url: "https://jambu.app/", start: 6, end: 15 }]);
    expect(result.cursor).toBe(15);
  });

  it("link novo por cima de outro troca o antigo", () => {
    const doc: ReviewDocument = { text: "aqui", marks: [{ type: "link", url: "https://velho.com/", start: 0, end: 4 }] };
    expect(addLink(doc, { start: 0, end: 4 }, "https://novo.com/").doc.marks).toEqual([
      { type: "link", url: "https://novo.com/", start: 0, end: 4 },
    ]);
  });
});

describe("insertDish", () => {
  it("entra o nome do prato marcado no cursor, e o cursor vai para depois dele", () => {
    const result = insertDish({ text: "O  estava ótimo", marks: [] }, { start: 2, end: 2 }, "d1", "Pão de queijo");
    expect(result.doc.text).toBe("O Pão de queijo estava ótimo");
    expect(result.doc.marks).toEqual([{ type: "dish", dishId: "d1", start: 2, end: 15 }]);
    expect(result.cursor).toBe(15);
  });

  it("com seleção, troca o trecho pelo prato", () => {
    const result = insertDish({ text: "O pão estava ótimo", marks: [] }, { start: 2, end: 5 }, "d1", "Pão de queijo");
    expect(result.doc.text).toBe("O Pão de queijo estava ótimo");
  });
});

describe("linkError · motivo mostrado no campo de link", () => {
  it("aceita endereço válido", () => {
    expect(linkError("jambu.app")).toBeNull();
  });
  it("explica quando o link é http", () => {
    expect(linkError("http://exemplo.com")).toBe("Use um link que comece com https://.");
  });
  it("pede um endereço de site no resto", () => {
    expect(linkError("não é link")).toBe("Digite um endereço de site, como jambu.app.");
  });
});
