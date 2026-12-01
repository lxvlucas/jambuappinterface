/**
 * Cabeçalho do feed que some ao descer e volta ao subir (padrão "quick return").
 * Devolve quanto dele está escondido (0 = inteiro, `height` = sumiu), a partir do valor
 * anterior e de quanto a lista andou (`delta`). Nunca esconde mais que a lista rolou:
 * perto do topo isso evita um buraco, e no quique do iOS (scroll negativo) ele aparece inteiro.
 */
export function headerOffset(hidden: number, delta: number, scrollY: number, height: number): number {
  "worklet";
  const limit = Math.min(height, Math.max(0, scrollY));
  return Math.min(limit, Math.max(0, hidden + delta));
}
