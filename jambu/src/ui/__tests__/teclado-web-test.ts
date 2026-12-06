import { acompanharTeclado, type JanelaComTeclado } from "@/ui/teclado-web";

// No Safari do iPhone o teclado não encolhe a página: só a área visível (visualViewport). O app (100dvh) ficava atrás
// do teclado, com o texto e o botão tampados. Com o teclado aberto, a página passa a ter a altura da área visível.
function janelaFalsa() {
  const ouvintes = new Map<string, () => void>();
  const propriedades = new Map<string, string>();
  const ativo = { scrollIntoView: jest.fn() };
  const janela = {
    innerHeight: 800,
    visualViewport: {
      height: 800,
      offsetTop: 0,
      addEventListener: (tipo: string, fn: () => void) => ouvintes.set(tipo, fn),
      removeEventListener: (tipo: string) => ouvintes.delete(tipo),
    },
    scrollTo: jest.fn(),
    document: {
      documentElement: {
        style: {
          setProperty: (nome: string, valor: string) => propriedades.set(nome, valor),
          removeProperty: (nome: string) => propriedades.delete(nome),
        },
      },
      activeElement: ativo as unknown,
    },
  };
  const abrirTeclado = (alturaVisivel: number, offsetTop = 0) => {
    janela.visualViewport.height = alturaVisivel;
    janela.visualViewport.offsetTop = offsetTop;
    ouvintes.get("resize")?.();
  };
  return { janela: janela as unknown as JanelaComTeclado, abrirTeclado, propriedades, ouvintes, ativo, scrollTo: janela.scrollTo };
}

describe("acompanharTeclado · web", () => {
  it("teclado aberto: a página fica com a altura visível, volta ao topo e o campo em foco aparece", () => {
    const f = janelaFalsa();
    acompanharTeclado(f.janela);

    f.abrirTeclado(450, 120);

    expect(f.propriedades.get("--altura-visivel")).toBe("450px");
    expect(f.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(f.ativo.scrollIntoView).toHaveBeenCalledWith({ block: "center" });
  });

  it("teclado fechado: volta à altura normal (sem a propriedade)", () => {
    const f = janelaFalsa();
    acompanharTeclado(f.janela);
    f.abrirTeclado(450);
    f.abrirTeclado(800);
    expect(f.propriedades.has("--altura-visivel")).toBe(false);
  });

  it("barra do Safari que some (diferença pequena) não conta como teclado", () => {
    const f = janelaFalsa();
    acompanharTeclado(f.janela);
    f.abrirTeclado(760);
    expect(f.propriedades.has("--altura-visivel")).toBe(false);
    expect(f.ativo.scrollIntoView).not.toHaveBeenCalled();
  });

  it("devolve a função que para de acompanhar", () => {
    const f = janelaFalsa();
    const parar = acompanharTeclado(f.janela);
    expect(f.ouvintes.size).toBe(2);
    parar();
    expect(f.ouvintes.size).toBe(0);
  });

  it("navegador sem visualViewport: não faz nada", () => {
    const f = janelaFalsa();
    const semViewport = { ...(f.janela as object), visualViewport: null } as unknown as JanelaComTeclado;
    expect(() => acompanharTeclado(semViewport)()).not.toThrow();
  });
});
