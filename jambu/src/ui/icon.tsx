import { Image } from "expo-image";

// SVGs exportados do Figma (assets/icons), usados como estão. A cor vem do tema via tintColor.
const sources = {
  album: require("@/assets/icons/album.svg"),
  // Selo do User's Choice: colorido no próprio SVG (verde + dourado); use sem `color`.
  award: require("@/assets/icons/award.svg"),
  back: require("@/assets/icons/back.svg"),
  bell: require("@/assets/icons/bell.svg"),
  bookmark: require("@/assets/icons/bookmark.svg"),
  // Estado "Ativo" do Figma (preenchido). Mesmo desenho do contorno, em qualquer tamanho.
  "bookmark-fill": require("@/assets/icons/bookmark-fill.svg"),
  // Câmera em três tamanhos do Figma (28 na grade, 24 nas origens, 20 no aviso): traço próprio de cada um.
  camera: require("@/assets/icons/camera.svg"),
  "camera-medium": require("@/assets/icons/camera-medium.svg"),
  "camera-small": require("@/assets/icons/camera-small.svg"),
  check: require("@/assets/icons/check.svg"),
  "chevron-down": require("@/assets/icons/chevron-down.svg"),
  "chevron-left": require("@/assets/icons/chevron-left.svg"),
  "chevron-right": require("@/assets/icons/chevron-right.svg"),
  close: require("@/assets/icons/close.svg"),
  // Só o traço (20 × 20), para botões que desenham o próprio vidro, como na avaliação.
  "close-small": require("@/assets/icons/close-small.svg"),
  cloche: require("@/assets/icons/cloche.svg"),
  // Cortar e girar: sem quadro no Figma; traço 1,8 arredondado como os outros ícones de 20.
  crop: require("@/assets/icons/crop.svg"),
  // "drag_handle" do card de prato (Figma, Material 3), recortado no quadro de 23,4 e sem a sombra.
  "drag-handle": require("@/assets/icons/drag-handle.svg"),
  // Lápis do "Editar prato" (Figma: 43,4 com a sombra suave em volta; o traço visível é ~26).
  edit: require("@/assets/icons/edit.svg"),
  expand: require("@/assets/icons/expand.svg"),
  grid: require("@/assets/icons/grid.svg"),
  flash: require("@/assets/icons/flash.svg"),
  heart: require("@/assets/icons/heart.svg"),
  "heart-fill": require("@/assets/icons/heart-fill.svg"),
  home: require("@/assets/icons/home.svg"),
  image: require("@/assets/icons/image.svg"),
  // Link do editor da crítica: sem quadro no Figma; traço 1,8 como os outros de 20.
  link: require("@/assets/icons/link.svg"),
  location: require("@/assets/icons/location.svg"),
  "map-pin": require("@/assets/icons/map-pin.svg"),
  // Pino da miniatura do mapa (Figma 08 · B3): colorido no próprio SVG (verde de ação + ponto preto); use sem `color`.
  // 21,12 × 26,4, com a ponta embaixo no centro.
  "map-pin-fill": require("@/assets/icons/map-pin-fill.svg"),
  menu: require("@/assets/icons/menu.svg"),
  "message-circle": require("@/assets/icons/message-circle.svg"),
  "more-horizontal": require("@/assets/icons/more-horizontal.svg"),
  next: require("@/assets/icons/next.svg"),
  "no-network": require("@/assets/icons/no-network.svg"),
  people: require("@/assets/icons/people.svg"),
  plus: require("@/assets/icons/plus.svg"),
  "plus-large": require("@/assets/icons/plus-large.svg"),
  rotate: require("@/assets/icons/rotate.svg"),
  search: require("@/assets/icons/search.svg"),
  "search-small": require("@/assets/icons/search-small.svg"),
  send: require("@/assets/icons/send.svg"),
  // Disparo da câmera (72): anel + miolo em cor/texto do escuro; a câmera é sempre escura.
  shutter: require("@/assets/icons/shutter.svg"),
  "skeleton-avatar": require("@/assets/icons/skeleton-avatar.svg"),
  // "Vários pratos" do Meal / Tile: 24,6 com a sombra do Figma em volta (o traço ocupa ~20).
  stack: require("@/assets/icons/stack.svg"),
  star: require("@/assets/icons/star.svg"),
  user: require("@/assets/icons/user.svg"),
} as const;

export type IconName = keyof typeof sources;

type Props = {
  name: IconName;
  size: number;
  /** Sem cor, o SVG aparece com as cores do Figma (ícones com fundo próprio, como fechar). */
  color?: string;
  /** Altura própria quando o SVG não é quadrado (map-pin: 15 × 15,25). */
  height?: number;
};

/** Ícone decorativo: quem dá o nome acessível é o botão que o contém. */
export function Icon({ name, size, color, height = size }: Props) {
  return (
    <Image
      source={sources[name]}
      tintColor={color}
      contentFit="contain"
      style={{ width: size, height }}
      accessible={false}
    />
  );
}
