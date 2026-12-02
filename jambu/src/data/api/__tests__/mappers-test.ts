import type { components } from "@/data/api/schema";
import { mealFromApi, mealRequestFromDraft, personFromProfile } from "@/data/api/mappers";
import type { ReviewDraft } from "@/domain/jambu";

type MealResponse = components["schemas"]["MealResponse"];

const API = "https://api.jambu.test";
const NOW = Date.parse("2026-12-01T15:00:00Z");

// Card como a API devolve (tipado pelo schema gerado de docs/openapi.json).
const card: MealResponse = {
  id: "meal-1",
  autor: {
    id: "user-1",
    username: "ana",
    nome: "Ana Jambu",
    avatar: { id: "foto-a", url: "/api/fotos/foto-a/conteudo", urlMiniatura: "/api/fotos/foto-a/miniatura", largura: 600, altura: 800 },
  },
  restaurante: { id: "rest-1", nome: "Coisas do Pará", bairro: "Cohajap", categoria: "LANCHONETE" },
  dishes: [
    {
      id: "dish-1",
      nome: "Tacacá",
      nota: 4.5,
      preco: 32.5,
      foto: { id: "foto-1", url: "/api/fotos/foto-1/conteudo", urlMiniatura: "/api/fotos/foto-1/miniatura", largura: 1080, altura: 1440 },
    },
    { id: "dish-2", nome: "Pato no tucupi", nota: 4, preco: null, foto: null },
  ],
  notaOverall: 4.25,
  review: "🍤 Pato bom, veja o site",
  reviewMarks: [
    { type: "dish", start: 3, end: 7, dishId: "dish-2" },
    { type: "bold", start: 8, end: 11 },
    { type: "link", start: 20, end: 24, url: "https://jambu.app/sobre" },
  ],
  choiceDishId: "dish-2",
  modalidade: null,
  dataRefeicao: "2026-12-01",
  publicadaEm: "2026-12-01T12:00:00Z",
  editadaEm: null,
  versao: 0,
  curtidas: 7,
  comentarios: 2,
  curtidaPorMim: true,
  salvaPorMim: true,
  seguindoAutor: false,
};

describe("mealFromApi · card da API → Meal das telas", () => {
  it("monta o Meal que as telas já usam", () => {
    const { meal } = mealFromApi(card, { apiUrl: API, now: NOW });
    expect(meal).toEqual({
      id: "meal-1",
      createdAt: "2026-12-01T12:00:00Z",
      timeAgo: "3h",
      user: { id: "user-1", name: "Ana Jambu", username: "ana", avatarUrl: `${API}/api/fotos/foto-a/conteudo`, bio: "" },
      restaurant: { id: "rest-1", name: "Coisas do Pará", category: "Lanchonete", location: "Cohajap" },
      dishes: [
        {
          id: "dish-1",
          name: "Tacacá",
          imageUrl: `${API}/api/fotos/foto-1/conteudo`,
          price: 32.5,
          rating: 4.5,
          photo: { width: 1080, height: 1440 },
        },
        { id: "dish-2", name: "Pato no tucupi", imageUrl: "", price: null, rating: 4 },
      ],
      review: "🍤 Pato bom, veja o site",
      reviewMarks: [
        { type: "dish", start: 3, end: 7, dishId: "dish-2" },
        { type: "bold", start: 8, end: 11 },
        { type: "link", start: 20, end: 24, url: "https://jambu.app/sobre" },
      ],
      choiceDishId: "dish-2",
      stats: { likesCount: 7, commentsCount: 2, savesCount: 0, sharesCount: 0 },
      comments: [],
    });
  });

  it("devolve à parte o que depende de quem lê", () => {
    expect(mealFromApi(card, { apiUrl: API, now: NOW })).toMatchObject({ likedByMe: true, savedByMe: true, followingAuthor: false });
  });

  it("aguenta os campos que podem vir nulos", () => {
    const { meal } = mealFromApi(
      {
        ...card,
        autor: { ...card.autor, avatar: null },
        restaurante: { id: "rest-2", nome: null, bairro: null, categoria: null },
        review: null,
        choiceDishId: null,
        reviewMarks: [],
      },
      { apiUrl: `${API}/`, now: NOW },
    );
    expect(meal.user.avatarUrl).toBe("");
    expect(meal.restaurant).toEqual({ id: "rest-2", name: "", category: "", location: "" });
    expect(meal.review).toBe("");
    expect(meal.choiceDishId).toBeNull();
    // Barra final na URL base não duplica.
    expect(meal.dishes[0]?.imageUrl).toBe(`${API}/api/fotos/foto-1/conteudo`);
  });
});

describe("personFromProfile · perfil da API → Person", () => {
  it("usa nome, bio e a foto aprovada", () => {
    expect(
      personFromProfile(
        {
          id: "user-1",
          username: "ana",
          nome: "Ana Jambu",
          bio: "Come de tudo",
          seguidores: 3,
          seguindo: 1,
          quantidadeMeals: 9,
          foto: null,
          seguidoPorMim: false,
        },
        API,
      ),
    ).toEqual({ id: "user-1", name: "Ana Jambu", username: "ana", avatarUrl: "", bio: "Come de tudo" });
  });
});

describe("mealRequestFromDraft · rascunho → pedido de publicação", () => {
  const draft: ReviewDraft = {
    restaurantId: "rest-1",
    dishes: [
      { id: "local-1", name: "Tacacá", imageUrl: "file:///1.jpg", price: 32.5, rating: 4.5 },
      { id: "local-2", name: "Pato", imageUrl: "file:///2.jpg", price: null, rating: 4 },
    ],
    review: "  Pato bom  ",
    reviewMarks: [
      { type: "dish", start: 2, end: 6, dishId: "local-2" },
      { type: "link", start: 7, end: 10, url: "https://jambu.app/" },
    ],
    choiceDishId: "local-2",
  };
  const fotos = { "local-1": "foto-1", "local-2": "foto-2" };

  it("aponta Choice e marcas pela posição do prato e manda a foto de cada um", () => {
    expect(mealRequestFromDraft(draft, fotos)).toEqual({
      restauranteId: "rest-1",
      dishes: [
        { nome: "Tacacá", nota: 4.5, preco: 32.5, fotoId: "foto-1" },
        { nome: "Pato", nota: 4, fotoId: "foto-2" },
      ],
      // A API recusa crítica com espaço nas pontas quando há marcas: o app apara e desloca as marcas.
      review: "Pato bom",
      reviewMarks: [
        { type: "dish", start: 0, end: 4, dishIndex: 1 },
        { type: "link", start: 5, end: 8, url: "https://jambu.app/" },
      ],
      choiceDishIndex: 1,
    });
  });

  it("sem Choice nem marcas, não manda os campos", () => {
    const pedido = mealRequestFromDraft({ ...draft, review: "Bom", reviewMarks: [], choiceDishId: null }, fotos);
    expect(pedido).not.toHaveProperty("choiceDishIndex");
    expect(pedido).not.toHaveProperty("reviewMarks");
  });

  it("recusa prato sem foto enviada", () => {
    expect(() => mealRequestFromDraft(draft, { "local-1": "foto-1" })).toThrow("Pato");
  });
});
