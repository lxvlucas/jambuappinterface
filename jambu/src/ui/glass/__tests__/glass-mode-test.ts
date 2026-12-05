import { glassMode, rimRadius, type GlassEnvironment } from "@/ui/glass/glass-mode";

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

describe("raio do traçado Frost", () => {
  test("pílula (radius.full) vira meia altura: sem rx/ry separados o SVG desenhava uma elipse", () => {
    expect(rimRadius(999, 335, 48)).toBe(23.75);
  });

  test("raio menor que meia altura fica igual, descontado o meio traço", () => {
    expect(rimRadius(16, 335, 120)).toBe(15.75);
  });

  test("sem raio, canto reto", () => {
    expect(rimRadius(0, 335, 48)).toBe(0);
  });
});
