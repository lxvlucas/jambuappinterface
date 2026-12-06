import { Alert } from "react-native";

export type Confirmacao = { titulo: string; mensagem?: string; /** Rótulo do botão que confirma (ex.: "Remover"). */ acao: string; destrutiva?: boolean };
export type OpcaoMenu = { texto: string; destrutiva?: boolean; acao: () => void };

/**
 * Pergunta antes de uma ação. No celular é o Alert do sistema; na web (confirm.web.ts) a confirmação do navegador,
 * porque lá o Alert.alert com botões não mostra nada.
 */
export function confirmar({ titulo, mensagem, acao, destrutiva = true }: Confirmacao): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      titulo,
      mensagem,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: acao, style: destrutiva ? "destructive" : "default", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Menu de opções (com "Cancelar" no fim). Na web: uma pergunta por opção, até a pessoa aceitar uma. */
export function escolher(titulo: string, opcoes: OpcaoMenu[]): void {
  Alert.alert(titulo, undefined, [
    ...opcoes.map((opcao) => ({ text: opcao.texto, style: opcao.destrutiva ? ("destructive" as const) : ("default" as const), onPress: opcao.acao })),
    { text: "Cancelar", style: "cancel" as const },
  ]);
}

/** Aviso só com "OK" (ex.: um erro). */
export function avisar(titulo: string, mensagem?: string): void {
  Alert.alert(titulo, mensagem);
}
