// Regras da tela "Adicionar restaurante" (Figma, seção 08, frames B e B2), sem React.
// "Estou no restaurante agora" marcado usa o GPS; desmarcado, o ponto marcado no mapa.
// O botão "Adicionar e continuar" só libera com nome e ponto.
import type { Categoria } from "@/data/api/cadastro-restaurante";
import { termoBuscavel } from "@/data/api/publicar";

export type Ponto = { latitude: number; longitude: number };
export type FormularioRestaurante = {
  nome: string;
  categoria: Categoria;
  estouNoLocal: boolean;
  pontoGps: Ponto | null;
  pontoMapa: Ponto | null;
};

/** Limite do nome na API (`@Size(max = 150)`). */
const NOME_MAXIMO = 150;

export const CATEGORIAS: readonly { valor: Categoria; rotulo: string }[] = [
  { valor: "RESTAURANTE", rotulo: "Restaurante" },
  { valor: "BAR", rotulo: "Bar" },
  { valor: "CAFE", rotulo: "Café" },
  { valor: "PADARIA", rotulo: "Padaria" },
  { valor: "LANCHONETE", rotulo: "Lanchonete" },
  { valor: "SORVETERIA", rotulo: "Sorveteria" },
];

/** O nome vem do que a pessoa digitou na busca. */
export function formularioInicial(termo: string): FormularioRestaurante {
  return { nome: termo.trim(), categoria: "RESTAURANTE", estouNoLocal: true, pontoGps: null, pontoMapa: null };
}

export function pontoEscolhido(f: FormularioRestaurante): Ponto | null {
  return f.estouNoLocal ? f.pontoGps : f.pontoMapa;
}

export function podeAdicionar(f: FormularioRestaurante): boolean {
  // Mesma regra da API: pelo menos 2 letras ou números depois de normalizar (sem acento, sem pontuação).
  return termoBuscavel(f.nome) && f.nome.trim().length <= NOME_MAXIMO && pontoEscolhido(f) !== null;
}

/** GPS negado ou indisponível: desmarca a caixa, o que mostra "Marcar no mapa". */
export function semPermissaoDeGps(f: FormularioRestaurante): FormularioRestaurante {
  return { ...f, estouNoLocal: false };
}

/** Texto curto abaixo da caixa quando ela desmarca sozinha (a pessoa entende por que o mapa apareceu). */
export function avisoSemGps(motivo: "negada" | "indisponivel"): string {
  return motivo === "negada"
    ? "Sem permissão de localização. Marque o lugar no mapa."
    : "Não deu para achar sua localização. Marque o lugar no mapa.";
}

const km = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "a 80 m" / "a 1,2 km" (aviso de parecidos perto). */
export function formatarDistancia(metros: number): string {
  return metros < 1000 ? `a ${Math.round(metros)} m` : `a ${km.format(metros / 1000)} km`;
}
