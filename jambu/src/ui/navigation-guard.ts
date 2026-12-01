/**
 * Um push por vez: depois de navegar, ignora novos pedidos por `windowMs`. Impede que um toque
 * duplo (ou dois cards tocados quase juntos) empilhe duas telas. Toques ignorados não esticam a
 * janela. `now` é injetável para o teste controlar o relógio.
 */
export function createNavigationGuard(windowMs: number, now: () => number = Date.now) {
  let last = -Infinity;
  return function allow(): boolean {
    const time = now();
    if (time - last < windowMs) return false;
    last = time;
    return true;
  };
}
