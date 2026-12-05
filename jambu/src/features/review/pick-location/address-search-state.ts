// Lista de sugestões do campo "Digite o endereço." (Figma C2), sem React.
import type { RespostaSugestoes, SugestaoEndereco } from "@/data/api/busca-endereco";

/** Mesmo mínimo da API: o Google só é consultado a partir de 3 letras. */
export const MINIMO_BUSCA = 3;

export type EstadoBusca =
  | { tipo: "oculta" }
  | { tipo: "buscando" }
  | { tipo: "lista"; itens: SugestaoEndereco[]; atribuicao: string }
  | { tipo: "aviso"; texto: string };

type Consulta = { carregando: boolean; erro: boolean; resposta: RespostaSugestoes | null };

const SEM_BUSCA: EstadoBusca = { tipo: "aviso", texto: "Não deu para buscar agora. Arraste o mapa até o lugar." };

export function estadoBusca(termo: string, { carregando, erro, resposta }: Consulta): EstadoBusca {
  const limpo = termo.trim();
  if (limpo.length < MINIMO_BUSCA) return { tipo: "oculta" };
  // Erro antes de tudo: com a lista anterior na tela (placeholder), um erro do termo novo ficaria escondido.
  if (erro) return SEM_BUSCA;
  if (resposta === null) return carregando ? { tipo: "buscando" } : { tipo: "oculta" };
  if (resposta.sugestoes.length > 0 && resposta.atribuicao)
    return { tipo: "lista", itens: resposta.sugestoes, atribuicao: resposta.atribuicao };
  if (resposta.estado === "SEM_RESULTADOS")
    return { tipo: "aviso", texto: `Nada encontrado para “${limpo}”. Arraste o mapa até o lugar.` };
  return SEM_BUSCA;
}
