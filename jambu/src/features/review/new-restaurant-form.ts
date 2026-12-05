// Regras da tela "Adicionar restaurante" (Figma, seção 08, frames B e B2), sem React.
// "Estou no restaurante agora" marcado usa o GPS; desmarcado, o ponto marcado no mapa.
// O botão "Adicionar e continuar" só libera com nome e ponto.
// E5 (B3): vindo de uma sugestão do Google, o endereço do Google já fica marcado (o ponto, a API pega de lá) e a
// tela pergunta "Você está no restaurante agora?"; "Sim" usa o GPS (a API troca o do Google se estiver perto).
import type { Categoria, DadosDoPonto } from "@/data/api/cadastro-restaurante";
import type { EnderecoDoPonto } from "@/data/api/endereco-ponto";
import { termoBuscavel } from "@/data/api/publicar";

export type Ponto = { latitude: number; longitude: number };
export type FormularioRestaurante = {
  nome: string;
  categoria: Categoria;
  estouNoLocal: boolean;
  pontoGps: Ponto | null;
  pontoMapa: Ponto | null;
  /** Modo Google (E5): endereço da sugestão, só exibido (nunca enviado nem guardado). Fora do modo, null. */
  enderecoGoogle: EnderecoGoogle | null;
  /** "Você está no restaurante agora?" ainda sem resposta: bloqueia o envio. */
  perguntaAqui: boolean;
};
export type EnderecoGoogle = { rua: string; regiao: string | null };

/** Sugestão do Google que veio sem endereço: a linha ainda diz de onde é o ponto. */
const ENDERECO_GOOGLE_SEM_TEXTO: EnderecoGoogle = { rua: "Endereço do Google Maps", regiao: null };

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

/** Conectivos que ficam em minúscula no meio do nome ("Casa do Tacacá"). */
const CONECTIVOS = new Set(["a", "as", "o", "os", "e", "de", "da", "das", "do", "dos", "no", "na", "em"]);

/**
 * "casa  do tacacá" → "Casa do Tacacá". Palavra que já tem maiúscula fica como a pessoa escreveu ("McDonald's").
 * Só o texto que a pessoa digitou: o nome do Google não pode virar dado nosso.
 */
function capitalizar(texto: string): string {
  return texto
    .trim()
    .split(/\s+/)
    .map((palavra, i) => {
      if (palavra !== palavra.toLocaleLowerCase("pt-BR")) return palavra;
      if (i > 0 && CONECTIVOS.has(palavra)) return palavra;
      return palavra.charAt(0).toLocaleUpperCase("pt-BR") + palavra.slice(1);
    })
    .join(" ");
}

/** O nome vem do que a pessoa digitou na busca, com as iniciais em maiúscula (ela pode editar). */
export function formularioInicial(termo: string): FormularioRestaurante {
  return {
    nome: capitalizar(termo),
    categoria: "RESTAURANTE",
    estouNoLocal: true,
    pontoGps: null,
    pontoMapa: null,
    enderecoGoogle: null,
    perguntaAqui: false,
  };
}

/** "Av. Litorânea, 8 - Quintas do Calhau, São Luís - MA" → rua em cima, o resto embaixo (Figma B3). */
export function dividirEnderecoGoogle(endereco: string | null): EnderecoGoogle | null {
  const texto = endereco?.trim() ?? "";
  if (!texto) return null;
  const corte = texto.indexOf(" - ");
  if (corte < 0) return { rua: texto, regiao: null };
  return { rua: texto.slice(0, corte).trim(), regiao: texto.slice(corte + 3).trim() || null };
}

/** Lugar novo do Google: o endereço da sugestão marcado e a pergunta aberta (o GPS só depois do "Sim"). */
export function formularioDoGoogle(termo: string, endereco: string | null): FormularioRestaurante {
  return {
    ...formularioInicial(termo),
    estouNoLocal: false,
    enderecoGoogle: dividirEnderecoGoogle(endereco) ?? ENDERECO_GOOGLE_SEM_TEXTO,
    perguntaAqui: true,
  };
}

/** Resposta do pop-up: "Sim" marca "Estou no restaurante agora" (pede o GPS); "Não" fica com o endereço do Google. */
export function responderAqui(f: FormularioRestaurante, sim: boolean): FormularioRestaurante {
  // Só a primeira resposta conta (um toque no fundo durante a saída do pop-up não desfaz o "Sim").
  if (!f.perguntaAqui) return f;
  return { ...f, perguntaAqui: false, estouNoLocal: sim };
}

export function pontoEscolhido(f: FormularioRestaurante): Ponto | null {
  return f.estouNoLocal ? f.pontoGps : f.pontoMapa;
}

/** O que vai no cadastro. GPS → APARELHO; pino do mapa → MAPA; endereço do Google marcado → GOOGLE (sem ponto). */
export function dadosDoPonto(f: FormularioRestaurante): DadosDoPonto | null {
  if (f.estouNoLocal) return f.pontoGps ? { origemPonto: "APARELHO", ...f.pontoGps } : null;
  if (f.pontoMapa) return { origemPonto: "MAPA", ...f.pontoMapa };
  return f.enderecoGoogle ? { origemPonto: "GOOGLE" } : null;
}

export function podeAdicionar(f: FormularioRestaurante): boolean {
  // Mesma regra da API: pelo menos 2 letras ou números depois de normalizar (sem acento, sem pontuação).
  return (
    termoBuscavel(f.nome) && f.nome.trim().length <= NOME_MAXIMO && !f.perguntaAqui && dadosDoPonto(f) !== null
  );
}

/** GPS negado ou indisponível: desmarca a caixa, o que mostra "Marcar no mapa" (no modo Google, volta ao endereço do Google). */
export function semPermissaoDeGps(f: FormularioRestaurante): FormularioRestaurante {
  return { ...f, estouNoLocal: false };
}

/** Texto curto abaixo da caixa quando ela desmarca sozinha (a pessoa entende por que o mapa apareceu). */
export function avisoSemGps(motivo: "negada" | "indisponivel", doGoogle = false): string {
  if (doGoogle) return "Não conseguimos sua localização; usamos o endereço do Google.";
  return motivo === "negada"
    ? "Sem permissão de localização. Marque o lugar no mapa."
    : "Não deu para achar sua localização. Marque o lugar no mapa.";
}

const km = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "a 80 m" / "a 1,2 km" (aviso de parecidos perto). */
export function formatarDistancia(metros: number): string {
  return metros < 1000 ? `a ${Math.round(metros)} m` : `a ${km.format(metros / 1000)} km`;
}

/** Figma B2/B3/B3b: a segunda opção de "Onde fica". "Abrir" e "Mudar" abrem o mapa; "Selecionar" volta ao ponto. */
export type OpcaoOutroEndereco = {
  titulo: string;
  subtitulo: string | null;
  atribuicao: string | null;
  acao: "Abrir" | "Mudar" | "Selecionar";
  marcada: boolean;
};

export function opcaoOutroEndereco(
  f: FormularioRestaurante,
  endereco: EnderecoDoPonto | null,
  buscando: boolean,
): OpcaoOutroEndereco {
  const marcada = !f.estouNoLocal;
  if (f.pontoMapa === null && f.enderecoGoogle)
    return {
      titulo: f.enderecoGoogle.rua,
      // `buscando` aqui: o "Mudar" está pegando o ponto do Google para abrir o mapa nele.
      subtitulo: buscando ? "Abrindo o mapa…" : f.enderecoGoogle.regiao,
      atribuicao: "Google Maps",
      acao: marcada ? "Mudar" : "Selecionar",
      marcada,
    };
  if (f.pontoMapa === null)
    return {
      titulo: "Adicionar outro endereço",
      subtitulo: "Marque no mapa onde o restaurante fica.",
      atribuicao: null,
      acao: "Abrir",
      marcada: false,
    };
  const acao = marcada ? "Mudar" : "Selecionar";
  if (endereco)
    return { titulo: endereco.rua, subtitulo: endereco.regiao, atribuicao: endereco.atribuicao, acao, marcada };
  return {
    titulo: buscando ? "Buscando endereço…" : "Ponto marcado no mapa",
    subtitulo: null,
    atribuicao: null,
    acao,
    marcada,
  };
}

/** Confirmar no mapa escolhe esse ponto, mesmo que o GPS estivesse marcado. */
export function confirmarPontoMapa(f: FormularioRestaurante, ponto: Ponto): FormularioRestaurante {
  return { ...f, pontoMapa: ponto, estouNoLocal: false };
}

/** Volta ao GPS sem apagar o ponto do mapa (a opção vira "Selecionar"). */
export function usarGps(f: FormularioRestaurante): FormularioRestaurante {
  return { ...f, estouNoLocal: true };
}

/** "Selecionar": usa de novo o ponto já marcado (ou o endereço do Google). Sem nenhum, não há o que selecionar. */
export function usarPontoMapa(f: FormularioRestaurante): FormularioRestaurante {
  return f.pontoMapa === null && f.enderecoGoogle === null ? f : { ...f, estouNoLocal: false };
}
