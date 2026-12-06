// Geometria da ferramenta de corte. O retângulo vive em pixels da imagem; a tela só converte com
// fitRect. Tudo 'worklet': roda a cada frame do gesto, na UI thread.

export type Rect = { x: number; y: number; width: number; height: number };
export type Corner = "topLeft" | "topRight" | "bottomLeft" | "bottomRight";

const clamp = (value: number, min: number, max: number) => {
  "worklet";
  return Math.min(max, Math.max(min, value));
};

/**
 * Maior retângulo centralizado com a proporção `aspect` (largura ÷ altura) dentro da foto.
 * null = livre: a foto inteira.
 */
export function presetRect(aspect: number | null, imageWidth: number, imageHeight: number): Rect {
  "worklet";
  if (aspect === null) return { x: 0, y: 0, width: imageWidth, height: imageHeight };
  let width = imageWidth;
  let height = width / aspect;
  if (height > imageHeight) {
    height = imageHeight;
    width = height * aspect;
  }
  return { x: (imageWidth - width) / 2, y: (imageHeight - height) / 2, width, height };
}

/** Onde a foto aparece inteira (contain) numa área `areaWidth × areaHeight`, e a escala usada. */
export function fitRect(
  imageWidth: number,
  imageHeight: number,
  areaWidth: number,
  areaHeight: number,
): Rect & { scale: number } {
  "worklet";
  const scale = Math.min(areaWidth / imageWidth, areaHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return { x: (areaWidth - width) / 2, y: (areaHeight - height) / 2, width, height, scale };
}

/** Arrastar o retângulo inteiro, sem sair da foto. */
export function moveCrop(rect: Rect, dx: number, dy: number, imageWidth: number, imageHeight: number): Rect {
  "worklet";
  return {
    ...rect,
    x: clamp(rect.x + dx, 0, imageWidth - rect.width),
    y: clamp(rect.y + dy, 0, imageHeight - rect.height),
  };
}

/**
 * Arrastar um canto: o canto oposto fica parado. Livre (aspect null) ou com a proporção travada.
 * Nunca sai da foto nem fica menor que `min` pixels.
 */
export function resizeCrop(
  rect: Rect,
  corner: Corner,
  dx: number,
  dy: number,
  aspect: number | null,
  imageWidth: number,
  imageHeight: number,
  min: number,
): Rect {
  "worklet";
  const sx = corner === "topRight" || corner === "bottomRight" ? 1 : -1;
  const sy = corner === "bottomLeft" || corner === "bottomRight" ? 1 : -1;
  const ax = sx > 0 ? rect.x : rect.x + rect.width;
  const ay = sy > 0 ? rect.y : rect.y + rect.height;
  const roomX = sx > 0 ? imageWidth - ax : ax;
  const roomY = sy > 0 ? imageHeight - ay : ay;
  const pulledX = rect.width + sx * dx;
  const pulledY = rect.height + sy * dy;

  let width: number;
  let height: number;
  if (aspect === null) {
    width = clamp(pulledX, min, roomX);
    height = clamp(pulledY, min, roomY);
  } else {
    const minWidth = Math.max(min, min * aspect);
    width = clamp(Math.max(pulledX, pulledY * aspect), minWidth, Math.min(roomX, roomY * aspect));
    height = width / aspect;
  }
  return { x: sx > 0 ? ax : ax - width, y: sy > 0 ? ay : ay - height, width, height };
}

/** Maior foto que a API guarda (post 3:4: 1080 × 1440; 1:1: 1080 × 1080). */
const MAX_UPLOAD_WIDTH = 1080;
const MAX_UPLOAD_HEIGHT = 1440;

/**
 * Tamanho para enviar a foto recortada: cabe em 1080 × 1440 mantendo a proporção; null se já cabe. Maior que isso a
 * API só joga fora, mas antes decodifica a foto inteira (memória do Render) e a rede leva mais tempo.
 */
export function uploadSize(width: number, height: number): { width: number; height: number } | null {
  const scale = Math.min(MAX_UPLOAD_WIDTH / width, MAX_UPLOAD_HEIGHT / height);
  if (scale >= 1) return null;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Retângulo final do ImageManipulator.crop: pixels inteiros, sempre dentro da foto. */
export function cropAction(rect: Rect, imageWidth: number, imageHeight: number) {
  const originX = clamp(Math.round(rect.x), 0, imageWidth - 1);
  const originY = clamp(Math.round(rect.y), 0, imageHeight - 1);
  return {
    originX,
    originY,
    width: Math.min(Math.round(rect.width), imageWidth - originX),
    height: Math.min(Math.round(rect.height), imageHeight - originY),
  };
}
