import { pushOnce } from "@/ui/navigate";

/**
 * Abre a janela de comentários de uma meal por cima da tela atual. Abre sem teclado: o teclado
 * sobe quando a pessoa toca no campo, levando o sheet para tela cheia no mesmo movimento.
 */
export function openComments(mealId: string) {
  pushOnce({ pathname: "/comments/[mealId]", params: { mealId } });
}
