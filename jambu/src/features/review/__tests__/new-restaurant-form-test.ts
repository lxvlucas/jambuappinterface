import {
  avisoSemGps,
  CATEGORIAS,
  confirmarPontoMapa,
  dadosDoPonto,
  dividirEnderecoGoogle,
  formularioDoGoogle,
  opcaoOutroEndereco,
  responderAqui,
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
    expect(f).toEqual({
      nome: "Aka", categoria: "RESTAURANTE", estouNoLocal: true, pontoGps: null, pontoMapa: null,
      enderecoGoogle: null, perguntaAqui: false,
    });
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

// E5: lugar novo vindo de uma sugestão do Google (Figma B3): endereço do Google marcado e a pergunta
// "Você está no restaurante agora?".
const LITORANEA = "Av. Litorânea, 8 - Quintas do Calhau, São Luís - MA";

describe("modo Google", () => {
  test("doGoogleComecaComOEnderecoMarcadoEAPergunta", () => {
    const f = formularioDoGoogle(" aka sushi", LITORANEA);
    expect(f.nome).toBe("Aka Sushi");
    expect(f.estouNoLocal).toBe(false);
    expect(f.perguntaAqui).toBe(true);
    expect(f.enderecoGoogle).toEqual({ rua: "Av. Litorânea, 8", regiao: "Quintas do Calhau, São Luís - MA" });
  });

  test("semResponderNaoDaParaAdicionar", () => {
    const f = formularioDoGoogle("aka", LITORANEA);
    expect(podeAdicionar(f)).toBe(false);
    expect(podeAdicionar(responderAqui(f, false))).toBe(true);
  });

  test("naoFicaComOEnderecoDoGoogle", () => {
    const f = responderAqui(formularioDoGoogle("aka", LITORANEA), false);
    expect(f.perguntaAqui).toBe(false);
    expect(dadosDoPonto(f)).toEqual({ origemPonto: "GOOGLE" });
  });

  test("simMarcaEstouAquiENaoMantemOGoogle", () => {
    const f = responderAqui(formularioDoGoogle("aka", LITORANEA), true);
    expect(f.estouNoLocal).toBe(true);
    // Esperando o GPS: ainda não dá para adicionar (nem vai como GOOGLE escondido).
    expect(dadosDoPonto(f)).toBeNull();
    expect(dadosDoPonto({ ...f, pontoGps: GPS })).toEqual({ origemPonto: "APARELHO", ...GPS });
  });

  test("simSemGpsVoltaAoGoogleComAviso", () => {
    const f = semPermissaoDeGps(responderAqui(formularioDoGoogle("aka", LITORANEA), true));
    expect(f.estouNoLocal).toBe(false);
    expect(dadosDoPonto(f)).toEqual({ origemPonto: "GOOGLE" });
    expect(avisoSemGps("indisponivel", true)).toBe("Não conseguimos sua localização; usamos o endereço do Google.");
    expect(avisoSemGps("negada", true)).toBe("Não conseguimos sua localização; usamos o endereço do Google.");
  });

  test("mudarNoMapaMandaOPontoDoMapa", () => {
    const f = confirmarPontoMapa(responderAqui(formularioDoGoogle("aka", LITORANEA), false), MAPA);
    expect(dadosDoPonto(f)).toEqual({ origemPonto: "MAPA", ...MAPA });
  });

  test("selecionarVoltaAoEnderecoDoGoogleDepoisDoGps", () => {
    const comGps = { ...responderAqui(formularioDoGoogle("aka", LITORANEA), true), pontoGps: GPS };
    expect(dadosDoPonto(usarPontoMapa(comGps))).toEqual({ origemPonto: "GOOGLE" });
  });

  test("foraDoModoGoogleComoHoje", () => {
    const f = { ...formularioInicial("aka"), pontoGps: GPS };
    expect(dadosDoPonto(f)).toEqual({ origemPonto: "APARELHO", ...GPS });
    expect(dadosDoPonto(confirmarPontoMapa(f, MAPA))).toEqual({ origemPonto: "MAPA", ...MAPA });
    expect(dadosDoPonto(formularioInicial("aka"))).toBeNull();
    expect(dadosDoPonto(semPermissaoDeGps(formularioInicial("aka")))).toBeNull();
  });

  test("dividirEnderecoGoogle", () => {
    expect(dividirEnderecoGoogle(LITORANEA)).toEqual({ rua: "Av. Litorânea, 8", regiao: "Quintas do Calhau, São Luís - MA" });
    expect(dividirEnderecoGoogle(" Rua Grande, Centro ")).toEqual({ rua: "Rua Grande, Centro", regiao: null });
    expect(dividirEnderecoGoogle(null)).toBeNull();
    expect(dividirEnderecoGoogle("  ")).toBeNull();
  });

  test("sugestaoSemEnderecoMostraEnderecoDoGoogleMaps", () => {
    const f = responderAqui(formularioDoGoogle("aka", null), false);
    expect(opcaoOutroEndereco(f, null, false).titulo).toBe("Endereço do Google Maps");
    expect(podeAdicionar(f)).toBe(true);
  });

  test("opcaoOutroEnderecoNoModoGoogle", () => {
    const f = responderAqui(formularioDoGoogle("aka", LITORANEA), false);
    expect(opcaoOutroEndereco(f, null, false)).toEqual({
      titulo: "Av. Litorânea, 8",
      subtitulo: "Quintas do Calhau, São Luís - MA",
      atribuicao: "Google Maps",
      acao: "Mudar",
      marcada: true,
    });
    expect(opcaoOutroEndereco(usarGps(f), null, false)).toEqual(expect.objectContaining({ acao: "Selecionar", marcada: false }));
  });

  test("respostaDepoisDeRespondidaNaoMudaNada", () => {
    // Toque no fundo durante a saída do pop-up chega como "Não" depois do "Sim": não pode desfazer o "Sim".
    const sim = responderAqui(formularioDoGoogle("aka", LITORANEA), true);
    expect(responderAqui(sim, false)).toBe(sim);
  });

  test("mudarEsperandoOPontoDoGoogleMostraQueEstaAbrindo", () => {
    const f = responderAqui(formularioDoGoogle("aka", LITORANEA), false);
    expect(opcaoOutroEndereco(f, null, true)).toEqual(
      expect.objectContaining({ titulo: "Av. Litorânea, 8", subtitulo: "Abrindo o mapa…" }),
    );
  });
});
