// Eatlist com a API (fase 5d-1): listas (minhas e salvas), posts e restaurantes salvos, criar lista (com capa 1:1)
// e adicionar itens. Funções puras: os hooks em src/data/eatlist-queries.ts só as embrulham no TanStack Query.
import type { Meal, NewCollection, Person, Restaurant, SavedCollection } from "@/domain/jambu";
import { listCover, type ListCover } from "@/domain/lists";
import { mealCover } from "@/domain/meals";
import type { ClienteApi } from "./cliente";
import { ErroApi } from "./http";
import { absoluteUrl, mealFromApi, restaurantFromResponse, type MapperContext } from "./mappers";
import type { Eu } from "./remoto";
import {
  fotoEnviadaSchema,
  listaResumoPageSchema,
  listaSchema,
  mealPageSchema,
  restauranteSalvoPageSchema,
  type RestauranteResumidoDto,
} from "./schemas";

/** Restaurante salvo/listado: dados + capa + resumo das avaliações. */
export type RestaurantRow = { restaurant: Restaurant; coverUrl: string | null; reviews: number; average: number | null };
export type ListRow = {
  collection: SavedCollection;
  mealCount: number;
  restaurantCount: number;
  /** Capa: foto própria, 1ª meal ou grade das 4 primeiras (domain/lists.ts). */
  cover: ListCover;
};
export type Eatlist = { lists: ListRow[]; meals: Meal[]; restaurants: RestaurantRow[] };
export type ListDetail = { collection: SavedCollection; mine: boolean; cover: ListCover; meals: Meal[]; restaurants: RestaurantRow[] };
/** O que dá para pôr numa lista: meus posts e o que salvei (posts e restaurantes). */
export type PickerData = { mine: Meal[]; savedMeals: Meal[]; savedRestaurants: RestaurantRow[] };

/** Primeira página de cada lista da aba (até 50 itens cada). */
const POR_PAGINA = 50;
const id = (valor: string) => encodeURIComponent(valor);
const dono = (d: { id: string; username: string; nome: string }): Person => ({ id: d.id, name: d.nome, username: d.username, avatarUrl: "", bio: "" });

export function restaurantRow(dto: RestauranteResumidoDto, apiUrl: string): RestaurantRow {
  return {
    restaurant: restaurantFromResponse(dto.restaurante),
    coverUrl: absoluteUrl(apiUrl, dto.capa?.url) || null,
    reviews: dto.quantidadeAvaliacoes,
    average: dto.notaMedia,
  };
}

async function mealsSalvas(cliente: ClienteApi, ctx: MapperContext): Promise<Meal[]> {
  const pagina = await cliente.ler(`/api/eu/salvos/meals?limite=${POR_PAGINA}`, mealPageSchema);
  return pagina.itens.map((dto) => mealFromApi(dto, ctx).meal);
}

async function restaurantesSalvos(cliente: ClienteApi, apiUrl: string): Promise<RestaurantRow[]> {
  const pagina = await cliente.ler(`/api/eu/salvos/restaurantes?limite=${POR_PAGINA}`, restauranteSalvoPageSchema);
  return pagina.itens.map((dto) => restaurantRow(dto, apiUrl));
}

/**
 * Aba Eatlist. A capa de cada linha: a capa própria aprovada; senão as fotos dos primeiros itens que a API manda
 * (grade a partir de 4, como a regra do app).
 */
export async function carregarEatlist(cliente: ClienteApi, ctx: MapperContext): Promise<Eatlist> {
  const [listas, meals, restaurants] = await Promise.all([
    cliente.ler(`/api/eu/listas?limite=${POR_PAGINA}`, listaResumoPageSchema),
    mealsSalvas(cliente, ctx),
    restaurantesSalvos(cliente, ctx.apiUrl),
  ]);
  const lists = listas.itens.map((l): ListRow => {
    const capa = absoluteUrl(ctx.apiUrl, l.capa?.url) || null;
    return {
      collection: { id: l.id, title: l.titulo, owner: dono(l.dono), description: l.descricao, mealIds: [], restaurantIds: [], coverUrl: capa },
      mealCount: l.quantidadeMeals,
      restaurantCount: l.quantidadeRestaurantes,
      cover: listCover({ photo: capa, meals: l.fotos.map((f) => absoluteUrl(ctx.apiUrl, f.url)), restaurants: [] }),
    };
  });
  return { lists, meals, restaurants };
}

/** Tela da lista. null = não existe. */
export async function carregarLista(cliente: ClienteApi, ctx: MapperContext, eu: Eu, listaId: string): Promise<ListDetail | null> {
  try {
    const dto = await cliente.ler(`/api/listas/${id(listaId)}`, listaSchema);
    const meals = dto.meals.map((m) => mealFromApi(m, ctx).meal);
    const restaurants = dto.restaurantes.map((r) => restaurantRow(r, ctx.apiUrl));
    const capa = absoluteUrl(ctx.apiUrl, dto.capa?.url) || null;
    const fotos = (urls: (string | null | undefined)[]) => urls.filter((url): url is string => !!url);
    return {
      collection: {
        id: dto.id,
        title: dto.titulo,
        owner: dono(dto.dono),
        description: dto.descricao,
        mealIds: meals.map((m) => m.id),
        restaurantIds: restaurants.map((r) => r.restaurant.id),
        coverUrl: capa,
      },
      mine: dto.minha && dto.dono.id === eu.id,
      cover: listCover({
        photo: capa,
        meals: fotos(meals.map((meal) => mealCover(meal)?.imageUrl)),
        restaurants: fotos(restaurants.map((r) => r.coverUrl)),
      }),
      meals,
      restaurants,
    };
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 404) return null;
    throw erro;
  }
}

export async function carregarPicker(cliente: ClienteApi, ctx: MapperContext, eu: Eu): Promise<PickerData> {
  const [meus, savedMeals, savedRestaurants] = await Promise.all([
    cliente.ler(`/api/usuarios/${id(eu.id)}/meals?limite=${POR_PAGINA}`, mealPageSchema),
    mealsSalvas(cliente, ctx),
    restaurantesSalvos(cliente, ctx.apiUrl),
  ]);
  return { mine: meus.itens.map((dto) => mealFromApi(dto, ctx).meal), savedMeals, savedRestaurants };
}

/**
 * Cria a lista com os itens escolhidos (Idempotency-Key repetida ao tentar de novo: não duplica) e, com foto
 * escolhida, envia a capa 1:1. Se só a capa falhar, a lista já existe: devolve o id do mesmo jeito (a capa sai
 * dos itens). Devolve o id para abrir a lista nova.
 */
export function criarCriadorDeListas(cliente: ClienteApi, novaChave: () => string) {
  const pendentes = new Map<string, string>();
  return async function criar(input: NewCollection): Promise<string> {
    const corpo = { titulo: input.title.trim(), descricao: input.description.trim(), mealIds: input.mealIds, restauranteIds: input.restaurantIds };
    const alvo = JSON.stringify(corpo);
    const chave = pendentes.get(alvo) ?? novaChave();
    pendentes.set(alvo, chave);
    const lista = await cliente.escrever("/api/listas", { metodo: "POST", corpo, headers: { "Idempotency-Key": chave } }, listaSchema);
    pendentes.delete(alvo);
    if (input.coverUrl) {
      try {
        await cliente.enviarArquivo(`/api/listas/${id(lista.id)}/capa`, { uri: input.coverUrl, nome: "capa.jpg", tipo: "image/jpeg" }, fotoEnviadaSchema);
      } catch {
        // A lista ficou criada; sem a capa própria, a capa vem dos itens.
      }
    }
    return lista.id;
  };
}

/** Adiciona itens no fim de uma lista minha (os que já estão nela são ignorados pela API). */
export async function adicionarALista(cliente: ClienteApi, listaId: string, items: { mealIds: string[]; restaurantIds: string[] }) {
  await cliente.escrever(
    `/api/listas/${id(listaId)}/itens`,
    { metodo: "POST", corpo: { mealIds: items.mealIds, restauranteIds: items.restaurantIds } },
    listaSchema,
  );
}
