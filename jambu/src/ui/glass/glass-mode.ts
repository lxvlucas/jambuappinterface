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
