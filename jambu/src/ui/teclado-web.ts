// Teclado na web (Safari do iPhone): o teclado não encolhe a página, só a área visível (visualViewport). O app tem a
// altura da página (100dvh), então o campo de texto e o botão de baixo ficavam atrás do teclado. Com o teclado
// aberto, a página passa a ter a altura da área visível (--altura-visivel, lida em public/index.html), volta ao topo
// (o Safari empurra a página para cima) e o campo em foco vai para o meio da tela.

/** O mínimo de `window` que importa aqui (para os testes passarem uma janela falsa). */
export type JanelaComTeclado = {
  innerHeight: number;
  visualViewport: {
    height: number;
    offsetTop: number;
    addEventListener: (tipo: "resize" | "scroll", fn: () => void) => void;
    removeEventListener: (tipo: "resize" | "scroll", fn: () => void) => void;
  } | null;
  scrollTo: (x: number, y: number) => void;
  document: {
    documentElement: { style: { setProperty: (nome: string, valor: string) => void; removeProperty: (nome: string) => void } };
    activeElement: unknown;
  };
};

/** Diferença menor que isso é a barra do Safari aparecendo e sumindo, não o teclado. */
const TECLADO_MINIMO = 120;
const PROPRIEDADE = "--altura-visivel";

/** Começa a acompanhar o teclado; devolve a função que para. */
export function acompanharTeclado(janela: JanelaComTeclado): () => void {
  const viewport = janela.visualViewport;
  if (!viewport) return () => {};
  let aberto = false;

  const ajustar = () => {
    const teclado = janela.innerHeight - viewport.height;
    const estilo = janela.document.documentElement.style;
    if (teclado < TECLADO_MINIMO) {
      if (aberto) estilo.removeProperty(PROPRIEDADE);
      aberto = false;
      return;
    }
    estilo.setProperty(PROPRIEDADE, `${Math.round(viewport.height)}px`);
    janela.scrollTo(0, 0);
    if (!aberto) {
      const ativo = janela.document.activeElement as { scrollIntoView?: (opcoes: { block: "center" }) => void } | null;
      ativo?.scrollIntoView?.({ block: "center" });
    }
    aberto = true;
  };

  viewport.addEventListener("resize", ajustar);
  viewport.addEventListener("scroll", ajustar);
  return () => {
    viewport.removeEventListener("resize", ajustar);
    viewport.removeEventListener("scroll", ajustar);
  };
}
