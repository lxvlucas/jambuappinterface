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

/** Proporções que a API confere ao pixel (largura : altura em inteiros). Outras seguem livres. */
const EXACT_RATIOS: { aspect: number; w: number; h: number }[] = [
  { aspect: 1, w: 1, h: 1 },
  { aspect: 3 / 4, w: 3, h: 4 },
];
/** Largura que a API aceita (post 3:4: 600–1080 × 800–1440; perfil e capa 1:1: 600–1080). */
const MIN_UPLOAD_WIDTH = 600;

type CropRect = ReturnType<typeof cropAction>;
export type FinalCrop = { crop: CropRect; resize: { width: number; height: number } | null };

/**
 * Corte e tamanho finais da foto. Em 1:1 e 3:4 o corte sai na proporção exata (múltiplo de 3 × 4, ou quadrado: só
 * encolhe, nunca sai da foto) e o tamanho fica entre 600 e 1080 de largura, ampliando a foto pequena: a API confere a
 * proporção ao pixel e recusa abaixo do mínimo. Livre e 9:16: o corte arredondado, cabendo em 1080 × 1440 e com o
 * lado menor de pelo menos 600 (ampliando a foto pequena), como a API pede para o post.
 */
export function finalCrop(rect: Rect, imageWidth: number, imageHeight: number, aspect: number | null): FinalCrop {
  const crop = cropAction(rect, imageWidth, imageHeight);
  const exact = aspect === null ? undefined : EXACT_RATIOS.find((r) => Math.abs(r.aspect - aspect) < 1e-6);
  if (!exact) return { crop, resize: postSize(crop.width, crop.height) };

  const k = Math.max(1, Math.min(Math.floor(crop.width / exact.w), Math.floor(crop.height / exact.h)));
  const exactCrop = { ...crop, width: k * exact.w, height: k * exact.h };
  const minK = Math.ceil(MIN_UPLOAD_WIDTH / exact.w);
  const maxK = Math.floor(MAX_UPLOAD_WIDTH / exact.w);
  const outK = Math.min(maxK, Math.max(minK, k));
  return { crop: exactCrop, resize: outK === k ? null : { width: outK * exact.w, height: outK * exact.h } };
}

/** O post aceita de 9:16 (a mais alta) a 16:9 (a mais larga), como a API (V27, 06/12). */
export function withinPostRange(width: number, height: number): boolean {
  return width * 16 >= height * 9 && width * 9 <= height * 16;
}

/** Cabe em 1080 × 1440; lado menor abaixo de 600 é ampliado até 600. null se já está dentro. */
function postSize(width: number, height: number): { width: number; height: number } | null {
  const shrink = uploadSize(width, height);
  if (shrink) return shrink;
  const shortSide = Math.min(width, height);
  if (shortSide >= MIN_UPLOAD_WIDTH) return null;
  const scale = MIN_UPLOAD_WIDTH / shortSide;
  return {
    width: width === shortSide ? MIN_UPLOAD_WIDTH : Math.round(width * scale),
    height: height === shortSide ? MIN_UPLOAD_WIDTH : Math.round(height * scale),
  };
}
