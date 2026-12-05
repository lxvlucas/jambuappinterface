import { Platform, type TextStyle } from "react-native";
import type { RatingBand } from "@/domain/rating-band";

// Fonte: Figma hub FLzZlD5DFbGyxTE4rOtVZ0, coleções "Jambu / Cor" (modos Escuro e Claro)
// e "Jambu / Medidas". O nome do Figma está ao lado de cada chave.

type RatingScale = Record<RatingBand, string>;

const darkRating: RatingScale = { 1: "#FF3333", 2: "#FFBE33", 3: "#FFF833", 4: "#96FF33", 5: "#33FF63" }; // nota/N

const dark = {
  background: "#000000", // cor/fundo — preto puro desde 30/11 (era #101110), igual no iPhone e no Android
  surface: "#1A1D1A", // cor/superficie
  raised: "#242924", // cor/elevado
  ink: "#F7F9F6", // cor/texto
  muted: "#ABB3AB", // cor/texto-suave
  line: "#303630", // cor/linha
  outline: "#869086", // cor/contorno
  action: "#3BE058", // cor/acao
  onAction: "#072C0D", // cor/sobre-acao
  notification: "#3BE058", // cor/notificacao → cor/acao
  error: "#FFB4AB", // cor/erro
  positive: "#B3FDBA", // cor/positivo
  emptyStar: "#636863", // cor/estrela-vazia
  scrim: "#0000008C", // vidro/scrim
  shadowFloating: "#0000003D", // sombra/flutuante
  award: "#FFCE0F", // dourado do selo Award (User's Choice)
  rating: darkRating,
  ratingText: darkRating, // nota/N-texto → nota/N
  glass: {
    navbar: "#10111094", // vidro/navbar
    navbarBorder: "#FFFFFF24", // vidro/navbar-borda
    button: "#10111033", // vidro/botao
    selectionIos: "#D9D9D936", // vidro/selecao-ios
    android: "#1A1D1AC2", // vidro/android
    selection: "#F7F9F624", // vidro/selecao
    frost: "#F7F9F624", // vidro/frost
    frostBorder: "#F7F9F638", // vidro/frost-borda
  },
};

export type ThemeColors = typeof dark;

const light: ThemeColors = {
  background: "#FFFFFF",
  surface: "#F2F5F2",
  raised: "#FFFFFF",
  ink: "#072C0D",
  muted: "#636863",
  line: "#DCE2DC",
  outline: "#636863",
  action: "#3BE058",
  onAction: "#072C0D",
  notification: "#3BE058",
  error: "#B42318",
  positive: "#21762F",
  emptyStar: "#DCE2DC",
  scrim: "#00000073",
  shadowFloating: "#101E121F",
  award: "#FFCE0F",
  rating: { 1: "#E52B2B", 2: "#E8A317", 3: "#E1CA16", 4: "#7ACC1F", 5: "#1FCC4B" },
  // No claro, o número do medidor usa cor/texto: as cores de nota claras não têm contraste para texto.
  ratingText: { 1: "#072C0D", 2: "#072C0D", 3: "#072C0D", 4: "#072C0D", 5: "#072C0D" },
  glass: {
    navbar: "#FFFFFF36",
    navbarBorder: "#072C0D1A",
    button: "#FFFFFF36", // → vidro/navbar
    selectionIos: "#072C0D1F",
    android: "#FFFFFFC7",
    selection: "#072C0D1F",
    frost: "#072C0D0D",
    frostBorder: "#072C0D38",
  },
};

export const palette = { dark, light } as const;

export const space = { 4: 4, 6: 6, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32 } as const;

export const radius = { 8: 8, 12: 12, 16: 16, 24: 24, full: 999 } as const;

/** alvo/ios = 44, alvo/android = 48. */
export const minTarget = Platform.OS === "ios" ? 44 : 48;

/** sombra/flutuante: navbar iOS (blur 24, y 6) e Android (blur 14, y 3). */
export const floatingShadow = (color: string) =>
  Platform.OS === "ios" ? `0px 6px 24px ${color}` : `0px 3px 14px ${color}`;

// Estilos de texto do Figma. Figtree é um TTF variável: conferir os pesos no Android.
const figtree = (fontWeight: TextStyle["fontWeight"], fontSize: number, lineHeight: number) =>
  ({ fontFamily: "Figtree", fontWeight, fontSize, lineHeight }) satisfies TextStyle;

export const type = {
  feedRestaurant: figtree("700", 20, 24),
  feedBody: figtree("400", 14, 20),
  feedPerson: figtree("500", 12, 18),
  feedMeta: figtree("400", 12, 18),
  feedRating: figtree("600", 20, 24),
  feedAction: figtree("500", 14, 20),
  feedDishCompact: figtree("400", 14, 17),
  feedReviewPreview: figtree("400", 14, 18),
  postRestaurant: figtree("700", 26, 32),
  postSection: figtree("600", 20, 24),
  postReview: figtree("400", 16, 23),
  postDishName: figtree("700", 18, 22),
  postAuthor: figtree("500", 14, 18),
  postControl: figtree("500", 14, 20),
  postComment: figtree("400", 14, 20),
  overallRating: { ...figtree("700", 84, 101), letterSpacing: -1.68 }, // -2% de 84
  // Avaliação (Figma "01 · Restaurante → galeria → foto")
  reviewTitle: figtree("600", 32, 37),
  reviewStep: figtree("600", 16, 23),
  reviewSection: figtree("600", 14, 20),
  reviewItem: figtree("600", 16, 21),
  reviewItemMeta: figtree("400", 12, 17),
  reviewLabel: figtree("500", 13, 19),
  reviewHeader: figtree("600", 20, 29),
  reviewAction: figtree("600", 14, 23),
  reviewTile: figtree("500", 12, 17),
  reviewHint: figtree("400", 13, 19),
  reviewBadge: figtree("600", 12, 17),
  reviewOrigin: figtree("600", 15, 20),
  reviewOriginMeta: figtree("400", 12, 16),
  /** "Abrir", "Mudar", "Selecionar" à direita das opções de "Onde fica" (Figma 08 · B2/B3). */
  reviewOptionAction: figtree("600", 16, 20),
  reviewDishTitle: figtree("600", 24, 35),
  reviewField: figtree("500", 18, 23),
  reviewRatingValue: figtree("600", 39.6, 57.9),
  reviewChoice: figtree("600", 15, 22),
  reviewError: figtree("500", 13, 18),
  button: figtree("600", 16, 22),
  reviewRestaurant: figtree("600", 18, 26),
  reviewBody: figtree("400", 16, 24),
  reviewTiny: figtree("400", 11, 16),
  reviewCardName: figtree("600", 16.374, 23.392),
  reviewCardRating: figtree("600", 28.07, 32.749),
  // Perfil e restaurante (Figma "Perfil · iOS", "Restaurante · iOS")
  profileHandle: figtree("600", 20, 24),
  profileStat: figtree("700", 18, 24),
  profileStatLabel: figtree("400", 13, 18),
  profileName: figtree("600", 15, 20),
  restaurantTitle: figtree("600", 24, 30),
  // Login (Figma "🔐 Login"): marca "jambu" nas boas-vindas, rótulo e ajuda do Jambu / Campo.
  brandWordmark: figtree("700", 44, 53),
  fieldLabel: figtree("500", 14, 18),
  fieldValue: figtree("400", 16, 20),
  fieldHelp: figtree("400", 12, 16),
} as const;
