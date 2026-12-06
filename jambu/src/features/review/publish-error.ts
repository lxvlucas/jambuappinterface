import { ErroApi, ErroRede } from "@/data/api/http";

const MAXIMO = 80;

/**
 * Motivo curto da falha ao publicar, mostrado na faixa "Não deu para publicar": "400 · requisicao_invalida",
 * "sem conexão" ou, se o próprio app falhou, o nome e a mensagem do erro. Só aparece na tela; nunca vai para log.
 */
export function motivoErroPublicar(erro: unknown): string {
  if (erro instanceof ErroApi) return erro.codigo ? `${erro.status} · ${erro.codigo}` : String(erro.status);
  if (erro instanceof ErroRede) return "sem conexão";
  if (erro instanceof Error) return `${erro.name}: ${erro.message}`.slice(0, MAXIMO);
  return "erro desconhecido";
}

/** Recusa da API (4xx com código, menos 401): o "detail" do ProblemDetail, que diz o que mudar. Senão, null. */
export function explicacaoDaApi(erro: unknown): string | null {
  if (!(erro instanceof ErroApi) || !erro.codigo || erro.status === 401) return null;
  return erro.status >= 400 && erro.status < 500 ? erro.message : null;
}
