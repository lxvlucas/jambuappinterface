// O que a tela "Onde foi essa experiência?" mostra (E4), sem React: cada linha já vem com a chave estável da FlatList.
// Sem texto: "Você está aqui?" (ou a linha de pedir a localização) e os recentes. Digitando: a lista única da API.
import type { ItemBusca } from "@/data/api/publicar";
import type { EstadoPerto } from "@/data/perto-de-mim";
import type { BuscaDeRestaurante } from "@/data/review-queries";
import type { Restaurant } from "@/domain/jambu";

export type LinhaTela =
  | { tipo: "titulo"; key: string; texto: string }
  | { tipo: "pedirPerto"; key: "pedirPerto" }
  | { tipo: "carregando"; key: string }
  | { tipo: "restaurante"; key: string; restaurant: Restaurant; endereco: string | null; nota: number | null; avaliacoes: number }
  | { tipo: "google"; key: string; googlePlaceId: string; nome: string; endereco: string | null }
  | { tipo: "atribuicao"; key: "atribuicao"; texto: string }
  | { tipo: "buscarNoGoogle"; key: "buscarNoGoogle"; carregando: boolean }
  | { tipo: "aviso"; key: "aviso"; texto: string }
  | { tipo: "adicionar"; key: "adicionar"; termo: string; destaque: boolean };

export type EntradaTela = {
  /** O texto do campo, já sem espaços nas pontas. */
  termo: string;
  busca: Pick<
    BuscaDeRestaurante,
    "searching" | "settled" | "isError" | "itens" | "atribuicaoGoogle" | "podeBuscarNoGoogle" | "buscandoNoGoogle"
  >;
  perto: { estado: EstadoPerto; lugares: Restaurant[] };
  /** null enquanto carrega. */
  recentes: Restaurant[] | null;
  recentesErro: boolean;
};

const doCatalogo = (prefixo: string, restaurant: Restaurant): LinhaTela => ({
  tipo: "restaurante",
  key: `${prefixo}:${restaurant.id}`,
  restaurant,
  endereco: restaurant.location || null,
  nota: null,
  avaliacoes: 0,
});

const daBusca = (item: ItemBusca): LinhaTela =>
  item.tipo === "jambu"
    ? { tipo: "restaurante", key: `jambu:${item.restaurant.id}`, restaurant: item.restaurant, endereco: item.endereco,
        nota: item.nota, avaliacoes: item.avaliacoes }
    : { tipo: "google", key: `google:${item.googlePlaceId}`, googlePlaceId: item.googlePlaceId, nome: item.nome,
        endereco: item.endereco };

function antesDeDigitar({ perto, recentes, recentesErro }: EntradaTela): LinhaTela[] {
  const linhas: LinhaTela[] = [];
  if (perto.estado === "pedir") linhas.push({ tipo: "pedirPerto", key: "pedirPerto" });
  if (perto.estado === "carregando" || perto.estado === "lista") {
    linhas.push({ tipo: "titulo", key: "titulo:perto", texto: "Você está aqui?" });
    if (perto.estado === "carregando") linhas.push({ tipo: "carregando", key: "carregando:perto" });
    else linhas.push(...perto.lugares.map((r) => doCatalogo("perto", r)));
  }
  if (recentesErro) {
    linhas.push({ tipo: "aviso", key: "aviso", texto: "Não foi possível carregar os restaurantes. Feche e tente de novo." });
  } else if (!recentes) {
    linhas.push({ tipo: "carregando", key: "carregando:recentes" });
  } else if (recentes.length > 0) {
    linhas.push({ tipo: "titulo", key: "titulo:recentes", texto: "Restaurantes recentes" });
    linhas.push(...recentes.map((r) => doCatalogo("recente", r)));
  } else if (perto.estado !== "lista") {
    linhas.push({ tipo: "aviso", key: "aviso", texto: "Você ainda não avaliou nenhum restaurante. Use a busca para encontrar o seu." });
  }
  return linhas;
}

/** Atribuição do Google no rodapé, sempre que há item dele na tela. */
const comAtribuicao = (linhas: LinhaTela[], atribuicao: string | null): LinhaTela[] =>
  atribuicao ? [...linhas, { tipo: "atribuicao", key: "atribuicao", texto: atribuicao }] : linhas;

function digitando({ termo, busca }: EntradaTela): LinhaTela[] {
  const linhas: LinhaTela[] = [];
  if (busca.itens.length > 0) {
    linhas.push({ tipo: "titulo", key: "titulo:resultados", texto: "Resultados" });
    linhas.push(...busca.itens.map(daBusca));
  }
  const respondido = busca.settled || busca.isError;
  // O link só vale para a resposta do termo atual: com a lista anterior na tela, forçaria o Google para o termo velho.
  if ((busca.settled && busca.podeBuscarNoGoogle) || busca.buscandoNoGoogle) {
    linhas.push({ tipo: "buscarNoGoogle", key: "buscarNoGoogle", carregando: busca.buscandoNoGoogle });
  }
  if (!respondido) {
    // Primeira busca, sem lista anterior: mostra que está buscando em vez da tela em branco.
    if (busca.itens.length === 0) linhas.push({ tipo: "carregando", key: "carregando:busca" });
    return comAtribuicao(linhas, busca.atribuicaoGoogle);
  }
  // Só depois da resposta do termo atual (ou do erro) dá para dizer "nada encontrado" e oferecer Adicionar.
  const vazia = busca.itens.length === 0;
  if (busca.isError) {
    linhas.push({ tipo: "aviso", key: "aviso", texto: "Não foi possível carregar os restaurantes. Tente de novo." });
  } else if (vazia) {
    linhas.push({ tipo: "aviso", key: "aviso", texto: `Nenhum restaurante encontrado para “${termo}”.` });
  }
  linhas.push({ tipo: "adicionar", key: "adicionar", termo, destaque: vazia });
  return comAtribuicao(linhas, busca.atribuicaoGoogle);
}

export function linhasDaTela(entrada: EntradaTela): LinhaTela[] {
  return entrada.busca.searching ? digitando(entrada) : antesDeDigitar(entrada);
}
