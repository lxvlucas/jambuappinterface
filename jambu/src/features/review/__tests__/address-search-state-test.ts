import { estadoBusca } from "@/features/review/pick-location/address-search-state";

const ITEM = { id: "ChIJ_rua", principal: "Avenida Litorânea", secundario: "Calhau, São Luís" };

describe("lista de sugestões do \"Onde fica?\"", () => {
  test("menos de 3 letras: lista fechada (o Google só é consultado a partir de 3)", () => {
    expect(estadoBusca(" li ", { carregando: false, erro: false, resposta: null })).toEqual({ tipo: "oculta" });
  });

  test("esperando a primeira resposta: buscando", () => {
    expect(estadoBusca("litoranea", { carregando: true, erro: false, resposta: null })).toEqual({ tipo: "buscando" });
  });

  test("com sugestões: lista e atribuição do Google", () => {
    const resposta = { sugestoes: [ITEM], estado: "DISPONIVEL", atribuicao: "Google Maps" };
    expect(estadoBusca("litoranea", { carregando: false, erro: false, resposta })).toEqual({
      tipo: "lista",
      itens: [ITEM],
      atribuicao: "Google Maps",
    });
  });

  test("nada encontrado: diz o termo e lembra que dá para arrastar", () => {
    const resposta = { sugestoes: [], estado: "SEM_RESULTADOS", atribuicao: null };
    expect(estadoBusca(" xyzw ", { carregando: false, erro: false, resposta })).toEqual({
      tipo: "aviso",
      texto: "Nada encontrado para “xyzw”. Arraste o mapa até o lugar.",
    });
  });

  test("erro na busca nova não fica escondido atrás da lista do termo anterior", () => {
    const anterior = { sugestoes: [ITEM], estado: "DISPONIVEL", atribuicao: "Google Maps" };
    expect(estadoBusca("litoranea 8", { carregando: false, erro: true, resposta: anterior })).toEqual({
      tipo: "aviso",
      texto: "Não deu para buscar agora. Arraste o mapa até o lugar.",
    });
  });

  test("erro, limite do dia ou Google fora do ar: aviso para arrastar o mapa", () => {
    const aviso = { tipo: "aviso", texto: "Não deu para buscar agora. Arraste o mapa até o lugar." };
    expect(estadoBusca("litoranea", { carregando: false, erro: true, resposta: null })).toEqual(aviso);
    for (const estado of ["LIMITE_DIARIO", "COTA_ESGOTADA", "DESATIVADO", "INDISPONIVEL"]) {
      const resposta = { sugestoes: [], estado, atribuicao: null };
      expect(estadoBusca("litoranea", { carregando: false, erro: false, resposta })).toEqual(aviso);
    }
  });
});
