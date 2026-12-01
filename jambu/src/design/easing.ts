import { cubicBezier, Easing } from "react-native-reanimated";
import { curves } from "./motion";

// Adapters das curvas de ./motion para o Reanimated.

/** Para withTiming / layout animations (Easing.bezier devolve uma factory). */
export const easeOut = Easing.bezier(...curves.out);
export const easeDrawer = Easing.bezier(...curves.drawer);

/**
 * Para transições e animações CSS do Reanimated (transitionTimingFunction / animationTimingFunction).
 * No nativo, string só vale para curvas predefinidas ("ease-out"…): "cubic-bezier(...)" como texto
 * passa no tsc e no web, mas quebra no iOS/Android. Curva paramétrica = helper cubicBezier().
 */
export const cssEaseOut = cubicBezier(...curves.out);
export const cssEaseDrawer = cubicBezier(...curves.drawer);
