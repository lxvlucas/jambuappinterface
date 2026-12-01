// Onde a sessão guarda o que precisa sobreviver ao app fechado. No nativo é o SecureStore
// (armazem-seguro.ts); nos testes, um Map. Nunca AsyncStorage/localStorage para segredo.
export interface Armazem {
  ler(chave: string): Promise<string | null>;
  gravar(chave: string, valor: string): Promise<void>;
  apagar(chave: string): Promise<void>;
}

/** Refresh token do canal nativo (segredo: só no SecureStore). */
export const CHAVE_REFRESH = "jambu.refresh";
/** operacaoId da renovação em andamento: repetir com o mesmo id depois de falha de rede ou app fechado. */
export const CHAVE_OPERACAO = "jambu.refresh.operacao";
