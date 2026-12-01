// Coração do curtir (Figma "Post / Curtir · 12 → 13", motion.md "Curtir"). Tudo 'worklet':
// roda a cada frame na UI thread, a partir de um único relógio `t` (ms desde o toque).

/** Curva cúbica (x1, y1, x2, y2), como cubic-bezier() do CSS: resolve x por Newton + bisseção. */
function cubic(x1: number, y1: number, x2: number, y2: number, progress: number): number {
  "worklet";
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (s: number) => ((ax * s + bx) * s + cx) * s;
  let s = progress;
  for (let i = 0; i < 8; i++) {
    const error = sampleX(s) - progress;
    if (Math.abs(error) < 1e-6) break;
    const slope = (3 * ax * s + 2 * bx) * s + cx;
    if (Math.abs(slope) < 1e-6) break;
    s -= error / slope;
  }
  if (s < 0 || s > 1 || Math.abs(sampleX(s) - progress) > 1e-4) {
    let low = 0;
    let high = 1;
    s = progress;
    for (let i = 0; i < 30; i++) {
      if (sampleX(s) < progress) low = s;
      else high = s;
      s = (low + high) / 2;
    }
  }
  return ((ay * s + by) * s + cy) * s;
}

const lerp = (from: number, to: number, amount: number) => {
  "worklet";
  return from + (to - from) * amount;
};
const clamp01 = (value: number) => {
  "worklet";
  return Math.min(1, Math.max(0, value));
};

/** Duração total do coração (o fim da última etapa de escala). */
export const heartDuration = 603;

/** Escala do coração no instante `t`: 1 → 0,4 → 1,55 → 0,85 → 1 com as curvas do Figma. */
export function heartScaleAt(t: number): number {
  "worklet";
  if (t <= 0 || t >= heartDuration) return 1;
  if (t < 38) return lerp(1, 0.4, cubic(1, 0, 0.5, 0.991, t / 38));
  if (t < 294) return lerp(0.4, 1.55, cubic(0.595, -0.06, 0.44, 1.078, (t - 38) / 256));
  if (t < 492) return lerp(1.55, 0.85, cubic(0.59, -0.06, 0.44, 1.08, (t - 294) / 198));
  return lerp(0.85, 1, cubic(0.59, -0.06, 0.44, 1.08, (t - 492) / 111));
}

/** O preenchimento verde entra nos primeiros 38 ms (enquanto o coração encolhe). */
export function heartFillAt(t: number): number {
  "worklet";
  return clamp01(t / 38);
}

export type Particle = {
  /** Posição final em relação ao centro do coração. */
  x: number;
  y: number;
  /** Onde nasce (perto da borda do coração) aos 180 ms. */
  fromX: number;
  fromY: number;
  size: number;
  /** Escala máxima (aos 240 ms). */
  peak: number;
};

// Figma, coração de 18: posição final (dx, dy), deslocamento de partida e escala máxima.
const figmaParticles: [number, number, number, number, number][] = [
  [0.09, -18.5, -0.05, 10.58, 0.9],
  [15.97, -15.86, -10.31, 10.29, 0.7],
  [17.07, -2.55, -9.17, 1.42, 1.15],
  [14.52, 13.25, -8.59, -7.79, 0.8],
  [1.31, 17.63, -0.71, -9.56, 1],
  [-13.08, 11.56, 7.07, -6.2, 0.65],
  [-19.93, -1.71, 11.96, 1.08, 1.1],
  [-10.93, -15.17, 6.27, 8.75, 0.75],
];
const figmaHeart = 18;
const figmaParticleSize = 2;

/** As 8 partículas, escaladas para um coração de `size`. */
export function burstParticles(size: number): Particle[] {
  const k = size / figmaHeart;
  return figmaParticles.map(([x, y, dx, dy, peak]) => ({
    x: x * k,
    y: y * k,
    fromX: (x + dx) * k,
    fromY: (y + dy) * k,
    size: figmaParticleSize * k,
    peak,
  }));
}

/**
 * Estado da partícula no instante `t`: nasce aos 180 ms (90% do auge), chega ao auge aos 240,
 * some até 600 ms; enquanto isso desliza da borda do coração até a posição final.
 */
export function particleAt(particle: Particle, t: number): { x: number; y: number; scale: number } {
  "worklet";
  const travel = cubic(0, 0.79, 0.28, 0.99, clamp01((t - 180) / 420));
  const x = lerp(particle.fromX, particle.x, travel);
  const y = lerp(particle.fromY, particle.y, travel);
  let scale = 0;
  if (t >= 180 && t <= 240) scale = lerp(particle.peak * 0.9, particle.peak, cubic(0.5, 0, 0.5, 1, (t - 180) / 60));
  else if (t > 240 && t < 600) scale = lerp(particle.peak, 0, cubic(0.51, 0, 0.76, 0.18, (t - 240) / 360));
  return { x, y, scale };
}
