import { burstParticles, heartScaleAt, particleAt } from "@/ui/reactions/burst";

// Figma "Post / Curtir · 12 → 13" (coração de 18): 8 partículas verdes de 2 px.
describe("burstParticles", () => {
  it("no tamanho do Figma (18), oito partículas nas posições finais do desenho", () => {
    const particles = burstParticles(18);
    expect(particles).toHaveLength(8);
    expect(particles[0]).toMatchObject({ x: 0.09, y: -18.5, size: 2 });
    expect(particles[6]).toMatchObject({ x: -19.93, y: -1.71 });
  });

  it("em outro tamanho, tudo escala junto (feed usa coração de 14)", () => {
    const [first] = burstParticles(14);
    expect(first.y).toBeCloseTo(-18.5 * (14 / 18));
    expect(first.size).toBeCloseTo(2 * (14 / 18));
  });

  it("todas param fora do coração no auge (1,55×) — motion.md", () => {
    const size = 18;
    const heartReach = (size / 2) * 1.55;
    for (const particle of burstParticles(size)) {
      expect(Math.hypot(particle.x, particle.y)).toBeGreaterThan(heartReach);
    }
  });
});

describe("heartScaleAt (linha do tempo de 603 ms)", () => {
  it.each([
    [0, 1],
    [38, 0.4],
    [294, 1.55],
    [492, 0.85],
    [603, 1],
    [900, 1],
  ])("aos %s ms vale %s", (time, scale) => {
    expect(heartScaleAt(time)).toBeCloseTo(scale, 2);
  });
});

describe("particleAt", () => {
  const [first] = burstParticles(18);

  it("antes dos 180 ms não aparece", () => {
    expect(particleAt(first, 100).scale).toBe(0);
  });

  it("aos 240 ms está no auge e já saiu do centro", () => {
    const state = particleAt(first, 240);
    expect(state.scale).toBeCloseTo(first.peak);
    expect(Math.abs(state.y)).toBeGreaterThan(Math.abs(first.fromY));
  });

  it("aos 600 ms sumiu, parada na posição final", () => {
    const state = particleAt(first, 600);
    expect(state.scale).toBeCloseTo(0);
    expect(state.x).toBeCloseTo(first.x);
    expect(state.y).toBeCloseTo(first.y);
  });
});
