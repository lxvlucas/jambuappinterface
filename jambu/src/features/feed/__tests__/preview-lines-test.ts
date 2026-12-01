import { previewLines } from "@/features/feed/preview-lines";

describe("previewLines", () => {
  it("crítica de até 3 linhas aparece inteira, sem Ver crítica", () => {
    expect(previewLines(["Uma linha ", "e outra."])).toEqual({
      full: ["Uma linha ", "e outra."],
      last: null,
    });
  });

  it("exatamente 3 linhas ainda cabem inteiras (fronteira)", () => {
    expect(previewLines(["a ", "b ", "c"]).last).toBeNull();
  });

  it("crítica longa: 2 linhas cheias e o resto na 3ª, que vai cortar antes de Ver crítica", () => {
    const lines = ["Eu gostei muito do ", "Cookie Red Velvet, ", "apesar de muito ", "doce. Desce bem."];
    expect(previewLines(lines)).toEqual({
      full: ["Eu gostei muito do ", "Cookie Red Velvet, "],
      last: "apesar de muito doce. Desce bem.",
    });
  });
});
