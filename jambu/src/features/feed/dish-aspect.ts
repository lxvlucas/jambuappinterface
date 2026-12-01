import { Image } from "react-native";
import { pictures } from "@/data/fixtures/pictures";
import type { Dish } from "@/domain/jambu";

/**
 * Proporção (altura ÷ largura) da foto do prato, sem carregar a imagem:
 * 1. o tamanho guardado no prato (galeria, câmera e seletor entregam ao escolher a foto);
 * 2. fotos locais das fixtures: lida do próprio asset;
 * 3. senão null (photoRow usa 3:4) — até a API devolver as dimensões junto com a foto (P1-1).
 */
export function dishAspect(dish: Dish): number | null {
  if (dish.photo) return dish.photo.height / dish.photo.width;
  const asset = pictures[dish.imageUrl];
  if (asset === undefined) return null;
  const source = Image.resolveAssetSource(asset);
  const width = source?.width ?? 0;
  const height = source?.height ?? 0;
  return width > 0 && height > 0 ? height / width : null;
}
