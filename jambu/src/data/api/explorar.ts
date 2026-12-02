// Explorar com a API (fase 5d-2): o início (em alta, restaurantes e pessoas da região) e a busca no servidor.
import type { Meal, Person } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { restaurantRow, type RestaurantRow } from "./eatlist";
import { absoluteUrl, mealFromApi, type MapperContext } from "./mappers";
import { termoBuscavel } from "./publicar";
import { buscaSchema, explorarSchema } from "./schemas";

/** Localização aproximada do aparelho (já arredondada), só para esta chamada. */
export type Ponto = { lat: number; lon: number };
export type ExploreHome = { region: string | null; trending: Meal[]; restaurants: RestaurantRow[]; people: Person[] };
export type ExploreSearch = { dishes: Meal[]; restaurants: RestaurantRow[]; people: Person[] };

type PessoaDto = { id: string; username: string; nome: string; avatar: { url: string } | null };
const pessoa = (dto: PessoaDto, apiUrl: string): Person => ({
  id: dto.id,
  name: dto.nome,
  username: dto.username,
  avatarUrl: absoluteUrl(apiUrl, dto.avatar?.url),
  bio: "",
});

/** Início do Explorar. Sem ponto, a API usa a região dos meus posts (ou o geral, com `region` null). */
export async function carregarExplorar(cliente: ClienteApi, ctx: MapperContext, ponto: Ponto | null): Promise<ExploreHome> {
  const caminho = ponto ? `/api/explorar?lat=${ponto.lat}&lon=${ponto.lon}` : "/api/explorar";
  const dto = await cliente.ler(caminho, explorarSchema);
  return {
    region: dto.regiao,
    trending: dto.emAlta.map((m) => mealFromApi(m, ctx).meal),
    restaurants: dto.restaurantesEmAlta.map((r) => restaurantRow(r, ctx.apiUrl)),
    people: dto.pessoasParaSeguir.map((p) => pessoa(p, ctx.apiUrl)),
  };
}

/** Busca do Explorar (2 letras ou números, como a API exige; antes disso, nada). */
export async function buscarNoExplorar(cliente: ClienteApi, ctx: MapperContext, termo: string): Promise<ExploreSearch> {
  if (!termoBuscavel(termo)) return { dishes: [], restaurants: [], people: [] };
  const dto = await cliente.ler(`/api/busca?q=${encodeURIComponent(termo.trim())}`, buscaSchema);
  return {
    dishes: dto.pratos.map((m) => mealFromApi(m, ctx).meal),
    restaurants: dto.restaurantes.map((r) => restaurantRow(r, ctx.apiUrl)),
    people: dto.pessoas.map((p) => pessoa(p, ctx.apiUrl)),
  };
}
