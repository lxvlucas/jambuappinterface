import { router, type Href } from "expo-router";
import { createNavigationGuard } from "./navigation-guard";

// Cobre a transição de push (~350 ms no iOS, mais no Android) com folga.
const allowPush = createNavigationGuard(600);

/** router.push com trava: um toque duplo abre a tela uma vez só. */
export function pushOnce(href: Href) {
  if (allowPush()) router.push(href);
}
