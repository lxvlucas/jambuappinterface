import {
  avisoSemGps,
  CATEGORIAS,
  formatarDistancia,
  formularioInicial,
  podeAdicionar,
  pontoEscolhido,
  semPermissaoDeGps,
} from "@/features/review/new-restaurant-form";

const GPS = { latitude: -2.53051, longitude: -44.30219 };
const MAPA = { latitude: -2.49, longitude: -44.25 };

describe("formulário de novo restaurante", () => {
  test("começa com o termo aparado, Restaurante e a caixa marcada", () => {
    const f = formularioInicial("  aka ");
    expect(f).toEqual({ nome: "aka", categoria: "RESTAURANTE", estouNoLocal: true, pontoGps: null, pontoMapa: null });
  });

  test("sem ponto não dá para adicionar", () => {
    expect(podeAdicionar(formularioInicial("aka"))).toBe(false);
  });

  test("com o GPS e a caixa marcada dá para adicionar", () => {
    expect(podeAdicionar({ ...formularioInicial("aka"), pontoGps: GPS })).toBe(true);
  });

  test("nome só com espaços não dá para adicionar", () => {
    expect(podeAdicionar({ ...formularioInicial("aka"), nome: "   ", pontoGps: GPS })).toBe(false);
  });

  test("nome sem 2 letras ou números não dá para adicionar (a API recusa)", () => {
    expect(podeAdicionar({ ...formularioInicial("a"), pontoGps: GPS })).toBe(false);
    expect(podeAdicionar({ ...formularioInicial("!!"), pontoGps: GPS })).toBe(false);
    expect(podeAdicionar({ ...formularioInicial("Bá"), pontoGps: GPS })).toBe(true);
  });

  test("nome com mais de 150 letras não dá para adicionar", () => {
    expect(podeAdicionar({ ...formularioInicial("aka"), nome: "a".repeat(151), pontoGps: GPS })).toBe(false);
  });

  test("caixa desmarcada usa o ponto do mapa, não o do GPS", () => {
    const f = { ...formularioInicial("aka"), estouNoLocal: false, pontoGps: GPS };
    expect(pontoEscolhido(f)).toBeNull();
    expect(pontoEscolhido({ ...f, pontoMapa: MAPA })).toEqual(MAPA);
  });

  test("sem permissão de GPS a caixa desmarca e o resto fica", () => {
    const f = { ...formularioInicial("aka"), categoria: "BAR" as const };
    expect(semPermissaoDeGps(f)).toEqual({ ...f, estouNoLocal: false });
  });

  test("categorias na ordem dos chips", () => {
    expect(CATEGORIAS.map((c) => c.rotulo)).toEqual(["Restaurante", "Bar", "Café", "Padaria", "Lanchonete", "Sorveteria"]);
    expect(CATEGORIAS.map((c) => c.valor)).toEqual(["RESTAURANTE", "BAR", "CAFE", "PADARIA", "LANCHONETE", "SORVETERIA"]);
  });
});

describe("formatarDistancia", () => {
  test("menos de 1 km em metros", () => {
    expect(formatarDistancia(80.4)).toBe("a 80 m");
  });

  test("1 km ou mais com uma casa e vírgula", () => {
    expect(formatarDistancia(1234)).toBe("a 1,2 km");
  });
});

describe("aviso quando o GPS não ajuda", () => {
  test("negado explica e manda para o mapa", () => {
    expect(avisoSemGps("negada")).toBe("Sem permissão de localização. Marque o lugar no mapa.");
  });

  test("sem sinal explica e manda para o mapa", () => {
    expect(avisoSemGps("indisponivel")).toBe("Não deu para achar sua localização. Marque o lugar no mapa.");
  });
});
