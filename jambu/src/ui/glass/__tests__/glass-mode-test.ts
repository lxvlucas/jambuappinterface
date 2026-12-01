import { glassMode, type GlassEnvironment } from "@/ui/glass/glass-mode";

const iosWithGlass: GlassEnvironment = {
  platform: "ios",
  liquidGlassAvailable: true,
  glassApiAvailable: true,
  reduceTransparency: false,
};

describe("glassMode", () => {
  it("usa o vidro nativo no iOS 26 com a API disponível", () => {
    expect(glassMode(iosWithGlass)).toBe("liquid");
  });

  it.each([
    ["Android", { platform: "android", liquidGlassAvailable: false, glassApiAvailable: false }],
    ["iOS anterior ao 26", { liquidGlassAvailable: false }],
    ["beta do iOS 26 sem a API (evita o crash)", { glassApiAvailable: false }],
  ])("cai para a superfície translúcida no %s", (_case, patch) => {
    expect(glassMode({ ...iosWithGlass, ...patch })).toBe("translucent");
  });

  it("respeita o Reduzir transparência do iOS", () => {
    expect(glassMode({ ...iosWithGlass, reduceTransparency: true })).toBe("translucent");
  });
});
