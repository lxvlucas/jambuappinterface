import type { Confirmacao, OpcaoMenu } from "./confirm";

export type { Confirmacao, OpcaoMenu } from "./confirm";

const texto = (titulo: string, mensagem?: string) => (mensagem ? `${titulo}\n\n${mensagem}` : titulo);

/** Web: o Alert.alert com botões do React Native não aparece; a confirmação é a do navegador. */
export function confirmar({ titulo, mensagem }: Confirmacao): Promise<boolean> {
  return Promise.resolve(globalThis.confirm(texto(titulo, mensagem)));
}

/** Web: sem menu nativo, pergunta opção por opção ("Trocar foto?", "Remover foto?") e faz a primeira aceita. */
export function escolher(titulo: string, opcoes: OpcaoMenu[]): void {
  const escolhida = opcoes.find((opcao) => globalThis.confirm(texto(titulo, `${opcao.texto}?`)));
  escolhida?.acao();
}

/** Web: o Alert.alert não aparece; o aviso é o do navegador. */
export function avisar(titulo: string, mensagem?: string): void {
  globalThis.alert(texto(titulo, mensagem));
}
