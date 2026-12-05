import { estadoPerto, validadeDosLugares } from "@/data/perto-de-mim";

const lugar = { id: "a", name: "A", category: "Bar", location: "Calhau" };
const parado = { isPending: true, isFetching: false, isError: false, data: undefined };

describe("Você está aqui? · estado da linha", () => {
  test("permissão ainda lida: nada aparece", () => {
    expect(estadoPerto({ permissao: undefined, pedido: false, lugares: parado })).toBe("oculto");
  });

  test("sem permissão e sem toque: a linha de pedir", () => {
    expect(estadoPerto({ permissao: "pedir", pedido: false, lugares: parado })).toBe("pedir");
  });

  test("negada: some", () => {
    expect(estadoPerto({ permissao: "negada", pedido: true, lugares: parado })).toBe("oculto");
  });

  test("concedida: carregando e depois a lista ou vazio", () => {
    expect(estadoPerto({ permissao: "concedida", pedido: false, lugares: parado })).toBe("carregando");
    const pronto = { isPending: false, isFetching: false, isError: false };
    expect(estadoPerto({ permissao: "concedida", pedido: false, lugares: { ...pronto, data: [lugar] } })).toBe("lista");
    expect(estadoPerto({ permissao: "concedida", pedido: false, lugares: { ...pronto, data: [] } })).toBe("vazio");
  });

  test("negou no toque (sem ponto): some; tocar de novo mostra carregando enquanto pergunta outra vez", () => {
    const negou = { isPending: false, isFetching: false, isError: false, data: null };
    expect(estadoPerto({ permissao: "pedir", pedido: true, lugares: negou })).toBe("oculto");
    expect(estadoPerto({ permissao: "pedir", pedido: true, lugares: { ...negou, isFetching: true } })).toBe("carregando");
  });

  test("falha na busca dos lugares: some", () => {
    expect(estadoPerto({ permissao: "concedida", pedido: false,
      lugares: { isPending: false, isFetching: false, isError: true, data: undefined } })).toBe("oculto");
  });
});

describe("Você está aqui? · validade do cache", () => {
  test("lugares achados valem 5 min; sem ponto (negou ou sem GPS) não valem: o próximo toque pergunta de novo", () => {
    expect(validadeDosLugares([lugar])).toBe(5 * 60 * 1000);
    expect(validadeDosLugares([])).toBe(5 * 60 * 1000);
    expect(validadeDosLugares(null)).toBe(0);
  });
});
