/**
 * Uma chamada por vez: enquanto a anterior não termina, novas chamadas devolvem null sem executar.
 * Termina (com sucesso ou erro) → libera. Usado no disparo da câmera (dois toques = uma foto).
 * Os argumentos vão para `run` em cada chamada (ex.: a câmera, lida do ref no toque).
 */
export function singleFlight<Args extends unknown[], T>(
  run: (...args: Args) => Promise<T>,
): (...args: Args) => Promise<T | null> {
  let busy = false;
  return async (...args) => {
    if (busy) return null;
    busy = true;
    try {
      return await run(...args);
    } finally {
      busy = false;
    }
  };
}
