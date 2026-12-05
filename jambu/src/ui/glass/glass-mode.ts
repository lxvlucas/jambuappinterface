export type GlassMode = "liquid" | "translucent";

export type GlassEnvironment = {
  platform: string;
  liquidGlassAvailable: boolean;
  glassApiAvailable: boolean;
  reduceTransparency: boolean;
};

export function glassMode(env: GlassEnvironment): GlassMode {
  const native =
    env.platform === "ios" && env.liquidGlassAvailable && env.glassApiAvailable;
  // isLiquidGlassAvailable() ignora acessibilidade: a pessoa pode ter pedido menos transparência.
  return native && !env.reduceTransparency ? "liquid" : "translucent";
}

/**
 * Raio do traçado Frost (retângulo SVG com 0,5 px de traço, inset de 0,25). Só com `rx`, o SVG limita cada eixo à
 * metade do próprio lado: num campo de 335 × 48 com radius.full o canto virava uma elipse do tamanho do campo.
 * Limitar à meia altura/largura antes dá a pílula certa.
 */
export function rimRadius(radius: number, width: number, height: number): number {
  return Math.max(0, Math.min(radius, width / 2, height / 2) - 0.25);
}
