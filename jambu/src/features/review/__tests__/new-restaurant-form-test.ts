import {
  avisoSemGps,
  CATEGORIAS,
  confirmarPontoMapa,
  opcaoOutroEndereco,
  usarGps,
  usarPontoMapa,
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
    expect(f).toEqual({ nome: "Aka", categoria: "RESTAURANTE", estouNoLocal: true, pontoGps: null, pontoMapa: null });
  });

  test("o nome começa com maiúscula em cada palavra, menos nos conectivos do meio", () => {
    expect(formularioInicial("vignoli").nome).toBe("Vignoli");
    expect(formularioInicial("  casa  do   tacacá ").nome).toBe("Casa do Tacacá");
    expect(formularioInicial("do bairro e cia").nome).toBe("Do Bairro e Cia");
  });

  test("palavra que a pessoa já escreveu com maiúscula fica como está", () => {
    expect(formularioInicial("McDonald's centro").nome).toBe("McDonald's Centro");
    expect(formularioInicial("BURGER night").nome).toBe("BURGER Night");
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

describe("opção \"outro endereço\" (Figma B2, B3 e B3b)", () => {
  const ENDERECO = { rua: "Av. Litorânea, 8", regiao: "Quintas do Calhau, São Luís", atribuicao: "Google Maps" };
  const base = formularioInicial("Aka");

  test("sem ponto: convida a abrir o mapa", () => {
    expect(opcaoOutroEndereco(base, null, false)).toEqual({
      titulo: "Adicionar outro endereço",
      subtitulo: "Marque no mapa onde o restaurante fica.",
      atribuicao: null,
      acao: "Abrir",
      marcada: false,
    });
  });

  test("ponto escolhido: rua em cima, bairro e cidade embaixo, \"Mudar\" reabre o mapa", () => {
    const f = { ...base, estouNoLocal: false, pontoMapa: MAPA };
    expect(opcaoOutroEndereco(f, ENDERECO, false)).toEqual({
      titulo: "Av. Litorânea, 8",
      subtitulo: "Quintas do Calhau, São Luís",
      atribuicao: "Google Maps",
      acao: "Mudar",
      marcada: true,
    });
  });

  test("ponto guardado mas GPS escolhido de novo: \"Selecionar\" volta a usar o ponto", () => {
    const f = { ...base, estouNoLocal: true, pontoMapa: MAPA };
    expect(opcaoOutroEndereco(f, ENDERECO, false)).toMatchObject({ acao: "Selecionar", marcada: false });
  });

  test("endereço ainda chegando ou que não veio: o ponto continua marcado", () => {
    const f = { ...base, estouNoLocal: false, pontoMapa: MAPA };
    expect(opcaoOutroEndereco(f, null, true)).toMatchObject({ titulo: "Buscando endereço…", subtitulo: null, atribuicao: null });
    expect(opcaoOutroEndereco(f, null, false)).toMatchObject({ titulo: "Ponto marcado no mapa", subtitulo: null, marcada: true });
  });

  test("confirmar no mapa escolhe o ponto, mesmo com o GPS marcado antes", () => {
    expect(confirmarPontoMapa(base, MAPA)).toMatchObject({ estouNoLocal: false, pontoMapa: MAPA });
  });

  test("trocar entre GPS e ponto não apaga o ponto; sem ponto, \"Selecionar\" não existe", () => {
    const comPonto = { ...base, estouNoLocal: false, pontoMapa: MAPA };
    expect(usarGps(comPonto)).toMatchObject({ estouNoLocal: true, pontoMapa: MAPA });
    expect(usarPontoMapa(usarGps(comPonto))).toMatchObject({ estouNoLocal: false, pontoMapa: MAPA });
    expect(usarPontoMapa(base)).toBe(base);
  });
});
