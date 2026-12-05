import type { ItemBusca } from "@/data/api/publicar";
import type { Restaurant } from "@/domain/jambu";
import { linhasDaTela, type EntradaTela } from "../restaurant-search/restaurant-search-state";

const lugar = (id: string, name = `Lugar ${id}`): Restaurant => ({ id, name, category: "Bar", location: "Calhau" });
const jambu = (id: string): ItemBusca => ({ tipo: "jambu", restaurant: lugar(id), endereco: "Rua 1, Calhau", nota: 4.5, avaliacoes: 3 });
const google = (id: string): ItemBusca => ({ tipo: "google", googlePlaceId: id, nome: `Google ${id}`, endereco: null });

const buscaParada = {
  searching: false, settled: false, isError: false, itens: [] as ItemBusca[], atribuicaoGoogle: null as string | null,
  podeBuscarNoGoogle: false, buscandoNoGoogle: false,
};

function entrada(extra: Partial<EntradaTela> = {}): EntradaTela {
  return {
    termo: "",
    busca: buscaParada,
    perto: { estado: "oculto", lugares: [] },
    recentes: [lugar("r1")],
    recentesErro: false,
    ...extra,
  };
}

const buscando = (extra: Partial<EntradaTela["busca"]>, termo = "mister burger") =>
  entrada({ termo, busca: { ...buscaParada, searching: true, settled: true, ...extra } });

const tipos = (e: EntradaTela) => linhasDaTela(e).map((l) => l.tipo);

describe("tela de busca de restaurante · o que aparece", () => {
  it("sem texto: Você está aqui? e depois os recentes", () => {
    const linhas = linhasDaTela(entrada({ perto: { estado: "lista", lugares: [lugar("p1"), lugar("r1")] } }));
    expect(linhas.map((l) => l.key)).toEqual([
      "titulo:perto", "perto:p1", "perto:r1", "titulo:recentes", "recente:r1",
    ]);
  });

  it("sem permissão: a linha de pedir antes dos recentes; carregando mostra o título e o indicador", () => {
    expect(tipos(entrada({ perto: { estado: "pedir", lugares: [] } }))).toEqual(["pedirPerto", "titulo", "restaurante"]);
    expect(tipos(entrada({ perto: { estado: "carregando", lugares: [] } }))).toEqual(["titulo", "carregando", "titulo", "restaurante"]);
  });

  it("perto oculto ou sem lugares some da tela", () => {
    expect(tipos(entrada())).toEqual(["titulo", "restaurante"]);
    expect(tipos(entrada({ perto: { estado: "vazio", lugares: [] } }))).toEqual(["titulo", "restaurante"]);
  });

  it("digitando: os resultados na ordem da API, a atribuição e o Adicionar discreto no fim", () => {
    const linhas = linhasDaTela(buscando({ itens: [jambu("a"), google("g1")], atribuicaoGoogle: "Google Maps" }));
    // A atribuição do Google fica no rodapé.
    expect(linhas.map((l) => l.key)).toEqual(["titulo:resultados", "jambu:a", "google:g1", "adicionar", "atribuicao"]);
    expect(linhas.at(-2)).toEqual({ tipo: "adicionar", key: "adicionar", termo: "mister burger", destaque: false });
  });

  it("lista vazia: avisa e dá o Adicionar em destaque", () => {
    const linhas = linhasDaTela(buscando({}, "zzqq"));
    expect(linhas).toEqual([
      { tipo: "aviso", key: "aviso", texto: "Nenhum restaurante encontrado para “zzqq”." },
      { tipo: "adicionar", key: "adicionar", termo: "zzqq", destaque: true },
    ]);
  });

  it("Google pulado: o link Buscar no Google Maps vem antes do Adicionar; buscando, ele mostra que está carregando", () => {
    expect(tipos(buscando({ itens: [jambu("a")], podeBuscarNoGoogle: true }))).toEqual(
      ["titulo", "restaurante", "buscarNoGoogle", "adicionar"],
    );
    const carregando = linhasDaTela(buscando({ itens: [jambu("a")], buscandoNoGoogle: true }));
    expect(carregando.find((l) => l.tipo === "buscarNoGoogle")).toEqual({ tipo: "buscarNoGoogle", key: "buscarNoGoogle", carregando: true });
    // Com a lista do termo anterior na tela, o link não aparece: forçaria o Google (pago) para o termo velho.
    expect(tipos(buscando({ settled: false, itens: [jambu("a")], podeBuscarNoGoogle: true }))).toEqual(["titulo", "restaurante"]);
  });

  it("não diz nada encontrado antes da resposta do termo atual", () => {
    const linhas = linhasDaTela(buscando({ settled: false, itens: [] }));
    expect(linhas).toEqual([{ tipo: "carregando", key: "carregando:busca" }]);
    // Com a lista do termo anterior na tela, ela fica, mas sem Adicionar até a resposta chegar.
    expect(tipos(buscando({ settled: false, itens: [jambu("a")] }))).toEqual(["titulo", "restaurante"]);
  });

  it("item do Google da lista anterior ainda na tela leva a atribuição junto", () => {
    expect(tipos(buscando({ settled: false, itens: [google("g1")], atribuicaoGoogle: "Google Maps" }))).toEqual(
      ["titulo", "google", "atribuicao"],
    );
  });

  it("erro: avisa e mantém o Adicionar", () => {
    expect(linhasDaTela(buscando({ settled: false, isError: true }))).toEqual([
      { tipo: "aviso", key: "aviso", texto: "Não foi possível carregar os restaurantes. Tente de novo." },
      { tipo: "adicionar", key: "adicionar", termo: "mister burger", destaque: true },
    ]);
  });

  it("sem recentes nem perto: a dica; recentes com erro: o aviso", () => {
    expect(linhasDaTela(entrada({ recentes: [] }))).toEqual([
      { tipo: "aviso", key: "aviso", texto: "Você ainda não avaliou nenhum restaurante. Use a busca para encontrar o seu." },
    ]);
    expect(linhasDaTela(entrada({ recentes: null, recentesErro: true }))).toEqual([
      { tipo: "aviso", key: "aviso", texto: "Não foi possível carregar os restaurantes. Feche e tente de novo." },
    ]);
    expect(linhasDaTela(entrada({ recentes: null }))).toEqual([{ tipo: "carregando", key: "carregando:recentes" }]);
  });

  it("linha do Jambu traz nota e endereço; recentes e perto usam o bairro", () => {
    const [, linha] = linhasDaTela(buscando({ itens: [jambu("a")] }));
    expect(linha).toEqual({ tipo: "restaurante", key: "jambu:a", restaurant: lugar("a"), endereco: "Rua 1, Calhau", nota: 4.5, avaliacoes: 3 });
    const [, recente] = linhasDaTela(entrada());
    expect(recente).toEqual({ tipo: "restaurante", key: "recente:r1", restaurant: lugar("r1"), endereco: "Calhau", nota: null, avaliacoes: 0 });
  });
});
