// Localização aproximada para o Explorar (decisão de 01/12: região pela localização do aparelho).
// - Só "durante o uso"; pergunta uma vez. Negou: segue sem localização (a API usa a região dos meus posts).
// - Precisão baixa (~1 km) e ainda arredondada para 2 casas (~1,1 km) antes de sair do aparelho.
// - Não é guardada: vai só na chamada do Explorar, e a API não grava nem loga.
// Localização precisa só em "Estou no restaurante agora" (Adicionar restaurante): vira o pino do lugar, sem
// arredondar, e vai só no corpo do cadastro. Nunca é guardada nem logada.
import * as Location from "expo-location";
import type { Ponto } from "./api/explorar";

type Permissao = {
  status: "granted" | "denied" | "undetermined";
  canAskAgain: boolean;
  /** Android 12+: a pessoa pode conceder só a aproximada ("coarse"). */
  android?: { accuracy: "fine" | "coarse" | "none" };
};
type Coordenadas = { latitude: number; longitude: number };

/** O que usamos do expo-location (injetável nos testes). */
export type Gps = {
  permissao: () => Promise<Permissao>;
  pedirPermissao: () => Promise<Permissao>;
  ultimaPosicao: () => Promise<Coordenadas | null>;
  posicaoAtual: () => Promise<Coordenadas>;
  posicaoPrecisa: () => Promise<Coordenadas>;
};

/** Última posição conhecida vale por 10 min (evita ligar o GPS a cada abertura). */
const IDADE_MAXIMA_MS = 10 * 60_000;

export const gpsDoAparelho: Gps = {
  permissao: () => Location.getForegroundPermissionsAsync(),
  pedirPermissao: () => Location.requestForegroundPermissionsAsync(),
  ultimaPosicao: async () => (await Location.getLastKnownPositionAsync({ maxAge: IDADE_MAXIMA_MS }))?.coords ?? null,
  posicaoAtual: async () => (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low })).coords,
  posicaoPrecisa: async () => {
    const { latitude, longitude } = (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })).coords;
    return { latitude, longitude };
  },
};

const arredondar = (valor: number) => Math.round(valor * 100) / 100;

/** Ponto aproximado do aparelho, ou null (sem permissão ou qualquer falha). Nunca lança. */
export async function obterLocalizacaoAproximada(gps: Gps = gpsDoAparelho): Promise<Ponto | null> {
  try {
    let permissao = await gps.permissao();
    if (permissao.status === "undetermined" && permissao.canAskAgain) permissao = await gps.pedirPermissao();
    if (permissao.status !== "granted") return null;
    const coords = (await gps.ultimaPosicao()) ?? (await gps.posicaoAtual());
    return { lat: arredondar(coords.latitude), lon: arredondar(coords.longitude) };
  } catch {
    return null;
  }
}

/**
 * Onde o aparelho está agora, com precisão de ~10 m. "negada": sem permissão ou só a aproximada (erraria o
 * restaurante em ~1 km); "indisponivel": GPS desligado, falhou ou demorou mais que `limiteMs` (dentro de prédio o
 * GPS preciso pode não responder nunca). Nunca lança.
 */
export async function obterLocalizacaoPrecisa(
  gps: Gps = gpsDoAparelho,
  limiteMs = 15_000,
): Promise<Coordenadas | "negada" | "indisponivel"> {
  try {
    let permissao = await gps.permissao();
    // Só a aproximada (ex.: concedida antes, no Explorar): no Android 12+ dá para pedir a troca pela precisa.
    const soAproximada = permissao.status === "granted" && permissao.android?.accuracy === "coarse";
    if ((permissao.status === "undetermined" || soAproximada) && permissao.canAskAgain) permissao = await gps.pedirPermissao();
    if (permissao.status !== "granted" || permissao.android?.accuracy === "coarse") return "negada";
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const demorou = new Promise<"indisponivel">((resolve) => {
      relogio = setTimeout(() => resolve("indisponivel"), limiteMs);
    });
    try {
      return await Promise.race([gps.posicaoPrecisa(), demorou]);
    } finally {
      clearTimeout(relogio);
    }
  } catch {
    return "indisponivel";
  }
}

/**
 * "Você está aqui?" (E4, opção C): só lê a permissão, nunca pergunta. "concedida": já dá para usar a precisa;
 * "pedir": a tela mostra "Ver lugares perto de mim" e pergunta no toque (inclusive quando só há a aproximada, que
 * erraria o lugar em ~1 km); "negada": não dá para perguntar de novo, a linha some. Nunca lança.
 */
export async function permissaoPrecisa(gps: Gps = gpsDoAparelho): Promise<"concedida" | "pedir" | "negada"> {
  try {
    const permissao = await gps.permissao();
    if (permissao.status === "granted" && permissao.android?.accuracy !== "coarse") return "concedida";
    return permissao.canAskAgain ? "pedir" : "negada";
  } catch {
    return "negada";
  }
}
