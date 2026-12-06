import { desktopBreakpoint, shellLayout } from "@/ui/shell-layout";

describe("shellLayout", () => {
  it("celular na web: sem colunas, o conteúdo usa a tela toda", () => {
    expect(shellLayout(390, "web")).toEqual({ desktop: false, contentWidth: 390 });
  });

  it("abaixo do breakpoint (tablet em pé): continua como no celular", () => {
    expect(shellLayout(desktopBreakpoint - 1, "web").desktop).toBe(false);
  });

  it("PC (1440): três colunas e a central limitada a 600", () => {
    expect(shellLayout(1440, "web")).toEqual({ desktop: true, contentWidth: 600 });
  });

  it("no breakpoint exato: a central ainda deixa espaço para as laterais", () => {
    const layout = shellLayout(desktopBreakpoint, "web");
    expect(layout.desktop).toBe(true);
    expect(desktopBreakpoint - layout.contentWidth).toBeGreaterThanOrEqual(400);
  });

  it("app nativo nunca usa as colunas, nem em tela larga", () => {
    expect(shellLayout(1280, "android")).toEqual({ desktop: false, contentWidth: 1280 });
    expect(shellLayout(1280, "ios").desktop).toBe(false);
  });
});
