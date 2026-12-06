// Validação na fronteira (fase 3b): toda resposta da API passa por aqui antes de virar ViewModel.
// Cada schema é amarrado ao tipo gerado de docs/openapi.json (`npm run api:tipos`) com `satisfies`:
// se a API mudar o contrato e este arquivo não, o `tsc` acusa.
// Ids e instantes ficam como string: a validação aqui é de formato do JSON, não de regra de negócio.
import { z } from "zod";
import type { components } from "./schema";

type Schemas = components["schemas"];

export const fotoSchema = z.object({
  id: z.string(),
  url: z.string(),
  urlMiniatura: z.string(),
  largura: z.number().int(),
  altura: z.number().int(),
}) satisfies z.ZodType<Schemas["FotoPublicaResponse"]>;

export const autorSchema = z.object({
  id: z.string(),
  username: z.string(),
  nome: z.string(),
  avatar: fotoSchema.nullable(),
}) satisfies z.ZodType<Schemas["AutorCard"]>;

export const categoriaSchema = z.enum(["RESTAURANTE", "CAFE", "PADARIA", "BAR", "LANCHONETE", "SORVETERIA"]);

export const restauranteCardSchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  bairro: z.string().nullable(),
  categoria: categoriaSchema.nullable(),
}) satisfies z.ZodType<Schemas["RestauranteCard"]>;

export const dishSchema = z.object({
  id: z.string(),
  nome: z.string(),
  nota: z.number(),
  preco: z.number().nullable(),
  foto: fotoSchema.nullable(),
}) satisfies z.ZodType<Schemas["DishResponse"]>;

// A API omite url/dishId quando não se aplicam (NON_NULL); type, start e end sempre vêm.
export const marcaSchema = z.object({
  type: z.enum(["bold", "italic", "link", "dish"]),
  start: z.number().int(),
  end: z.number().int(),
  url: z.string().optional(),
  dishId: z.string().optional(),
}) satisfies z.ZodType<Schemas["MarcaReviewResponse"]>;

export const mealSchema = z.object({
  id: z.string(),
  autor: autorSchema,
  restaurante: restauranteCardSchema,
  dishes: z.array(dishSchema),
  notaOverall: z.number(),
  review: z.string().nullable(),
  reviewMarks: z.array(marcaSchema),
  choiceDishId: z.string().nullable(),
  modalidade: z.enum(["PRESENCIAL", "DELIVERY", "RETIRADA"]).nullable(),
  dataRefeicao: z.string(),
  publicadaEm: z.string(),
  editadaEm: z.string().nullable(),
  versao: z.number().int(),
  curtidas: z.number().int(),
  comentarios: z.number().int(),
  curtidaPorMim: z.boolean(),
  salvaPorMim: z.boolean(),
  seguindoAutor: z.boolean(),
}) satisfies z.ZodType<Schemas["MealResponse"]>;

export const mealPageSchema = z.object({
  itens: z.array(mealSchema),
  proximoCursor: z.string().nullable(),
}) satisfies z.ZodType<Schemas["PaginaCursorMealResponse"]>;

export const perfilSchema = z.object({
  id: z.string(),
  username: z.string(),
  nome: z.string(),
  bio: z.string(),
  seguidores: z.number().int(),
  seguindo: z.number().int(),
  quantidadeMeals: z.number().int(),
  foto: fotoSchema.nullable(),
  seguidoPorMim: z.boolean(),
}) satisfies z.ZodType<Schemas["PerfilResponse"]>;

export const usuarioResumoSchema = z.object({
  id: z.string(),
  username: z.string(),
  nome: z.string(),
}) satisfies z.ZodType<Schemas["UsuarioResumoResponse"]>;

export const restauranteResumoSchema = z.object({
  id: z.string(),
  nome: z.string().nullable(),
  bairro: z.string().nullable(),
  endereco: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  categoria: categoriaSchema.nullable(),
  origem: z.enum(["LEGADO", "GOOGLE_PLACES", "USUARIO", "OVERTURE"]),
  situacao: z.enum(["ATIVO", "PROVISORIO", "REJEITADO"]),
  googlePlaceId: z.string().nullable(),
  overtureId: z.string().nullable(),
  atribuicaoCatalogo: z.string().nullable(),
  versao: z.number().int(),
}) satisfies z.ZodType<Schemas["RestauranteResumo"]>;

/** POST /api/restaurantes/cadastros: o restaurante criado/reaproveitado ou os parecidos perto para confirmar. */
export const cadastroRestauranteSchema = z.object({
  situacao: z.string(),
  restaurante: restauranteResumoSchema.nullable(),
  candidatos: z.array(
    z.object({ restaurante: restauranteResumoSchema, distanciaMetros: z.number(), similaridade: z.number() }),
  ),
}) satisfies z.ZodType<Schemas["CadastroRestauranteResponse"]>;

/** POST /api/restaurantes/proximos: lugares do catálogo perto do ponto, do mais perto ao mais longe. */
export const proximosSchema = z.object({
  itens: z.array(z.object({ restaurante: restauranteResumoSchema, distanciaMetros: z.number() })),
}) satisfies z.ZodType<Schemas["RestaurantesProximosResponse"]>;

/** Uma linha da busca (E3): nome em cima, rua e bairro embaixo; JAMBU com nota, GOOGLE só com o place_id. */
const resultadoBuscaSchema = z.object({
  tipo: z.enum(["JAMBU", "GOOGLE"]),
  nome: z.string().nullable(),
  endereco: z.string().nullable(),
  restaurante: restauranteResumoSchema.nullable(),
  googlePlaceId: z.string().nullable(),
  notaMedia: z.number().nullable(),
  quantidadeAvaliacoes: z.number(),
}) satisfies z.ZodType<Schemas["ResultadoBusca"]>;

/** Sugestão do Google como o app antigo recebe (até a E4, que passa a usar só `resultados`). */
const sugestaoLugarSchema = z.object({
  googlePlaceId: z.string(),
  descricao: z.string(),
  nome: z.string(),
  endereco: z.string().nullable(),
}) satisfies z.ZodType<Schemas["SugestaoLugar"]>;

export const sugestoesSchema = z.object({
  resultados: z.array(resultadoBuscaSchema),
  locais: z.array(restauranteResumoSchema),
  itens: z.array(sugestaoLugarSchema),
  estadoExterno: z.string(),
  podeVerMais: z.boolean(),
  podeAdicionar: z.boolean(),
  tokenSessao: z.string().nullable(),
  atribuicaoGoogleMaps: z.string().nullable(),
}) satisfies z.ZodType<Schemas["SugestoesRestaurantesResponse"]>;

/** Endereço curto do ponto confirmado no mapa: só para exibir (os termos do Google não deixam guardar). */
export const enderecoPontoSchema = z.object({
  rua: z.string().nullable(),
  regiao: z.string().nullable(),
  estado: z.string(),
  atribuicao: z.string().nullable(),
}) satisfies z.ZodType<Schemas["EnderecoPontoResponse"]>;

export const sugestoesEnderecoSchema = z.object({
  sugestoes: z.array(
    z.object({
      googlePlaceId: z.string(),
      principal: z.string(),
      secundario: z.string().nullable(),
    }) satisfies z.ZodType<Schemas["SugestaoEndereco"]>,
  ),
  estado: z.string(),
  atribuicao: z.string().nullable(),
}) satisfies z.ZodType<Schemas["SugestoesEnderecoResponse"]>;

export const localEnderecoSchema = z.object({
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  estado: z.string(),
}) satisfies z.ZodType<Schemas["LocalEnderecoResponse"]>;

export const fotoEnviadaSchema = z.object({
  id: z.string(),
  status: z.enum(["PENDENTE", "EM_ANALISE", "APROVADA", "REJEITADA", "EM_REVISAO", "REMOVIDA"]),
  atual: z.boolean(),
  largura: z.number().int(),
  altura: z.number().int(),
  mensagem: z.string().nullable(),
  url: z.string().nullable(),
  urlMiniatura: z.string().nullable(),
  criadaEm: z.string(),
  atualizadaEm: z.string(),
}) satisfies z.ZodType<Schemas["FotoResponse"]>;

export const restauranteResumidoSchema = z.object({
  restaurante: restauranteResumoSchema,
  capa: fotoSchema.nullable(),
  notaMedia: z.number().nullable(),
  quantidadeAvaliacoes: z.number().int(),
}) satisfies z.ZodType<Schemas["RestauranteResumido"]>;

export const restauranteSalvoPageSchema = z.object({
  itens: z.array(restauranteResumidoSchema.extend({ salvoEm: z.string() })),
  proximoCursor: z.string().nullable(),
}) satisfies z.ZodType<Schemas["PaginaCursorRestauranteSalvoResponse"]>;

export const listaResumoPageSchema = z.object({
  itens: z.array(
    z.object({
      id: z.string(),
      titulo: z.string(),
      descricao: z.string(),
      dono: usuarioResumoSchema,
      minha: z.boolean(),
      capa: fotoSchema.nullable(),
      quantidadeMeals: z.number().int(),
      quantidadeRestaurantes: z.number().int(),
      fotos: z.array(fotoSchema),
    }),
  ),
  pagina: z.number().int(),
  total: z.number().int(),
}) satisfies z.ZodType<Schemas["PaginaResponseListaResumoResponse"]>;

export const listaSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  descricao: z.string(),
  dono: usuarioResumoSchema,
  minha: z.boolean(),
  salvaPorMim: z.boolean(),
  capa: fotoSchema.nullable(),
  meals: z.array(mealSchema),
  restaurantes: z.array(restauranteResumidoSchema),
}) satisfies z.ZodType<Schemas["ListaResponse"]>;

const pessoaSugeridaSchema = z.object({
  id: z.string(),
  username: z.string(),
  nome: z.string(),
  avatar: fotoSchema.nullable(),
  quantidadeMeals: z.number().int(),
}) satisfies z.ZodType<Schemas["PessoaSugerida"]>;

export const explorarSchema = z.object({
  regiao: z.string().nullable(),
  emAlta: z.array(mealSchema),
  restaurantesEmAlta: z.array(restauranteResumidoSchema),
  pessoasParaSeguir: z.array(pessoaSugeridaSchema),
}) satisfies z.ZodType<Schemas["ExplorarResponse"]>;

export const buscaSchema = z.object({
  pratos: z.array(mealSchema),
  restaurantes: z.array(restauranteResumidoSchema),
  pessoas: z.array(pessoaSugeridaSchema),
}) satisfies z.ZodType<Schemas["BuscaResponse"]>;

export const restauranteSchema = z.object({
  id: z.string(),
  googlePlaceId: z.string().nullable(),
  nome: z.string().nullable(),
  bairro: z.string().nullable(),
  endereco: z.string().nullable(),
  dadosExternosDisponiveis: z.boolean(),
  origem: z.string(),
  googleMapsUri: z.string().nullable(),
  atribuicoes: z.array(z.object({ provedor: z.string(), uri: z.string() })),
  atribuicaoGoogleMaps: z.string().nullable(),
  notaMedia: z.number().nullable(),
  quantidadeAvaliacoes: z.number().int(),
  quantidadePratos: z.number().int(),
  situacao: z.enum(["ATIVO", "PROVISORIO", "REJEITADO"]),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  categoria: categoriaSchema.nullable(),
  overtureId: z.string().nullable(),
  atribuicaoCatalogo: z.string().nullable(),
  versao: z.number().int(),
  ultimaAvaliacaoEm: z.string().nullable(),
  salvoPorMim: z.boolean(),
}) satisfies z.ZodType<Schemas["RestauranteResponse"]>;

export const comentarioSchema = z.object({
  id: z.string(),
  // Mesmo autor do card; "avatar" pode faltar enquanto a API em produção for a anterior.
  autor: autorSchema.extend({ avatar: fotoSchema.nullish().transform((foto) => foto ?? null) }),
  texto: z.string(),
  criadoEm: z.string(),
}) satisfies z.ZodType<Schemas["ComentarioResponse"]>;

export const comentarioPageSchema = z.object({
  itens: z.array(comentarioSchema),
  proximoCursor: z.string().nullable(),
}) satisfies z.ZodType<Schemas["PaginaCursorComentarioResponse"]>;

export const contaSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
  nome: z.string(),
  bio: z.string(),
}) satisfies z.ZodType<Schemas["ContaResponse"]>;

export const sessaoSchema = z.object({
  token: z.string(),
  expiraEm: z.string(),
  refreshToken: z.string(),
  sessaoId: z.string(),
  expiraSessaoEm: z.string(),
}) satisfies z.ZodType<Schemas["SessaoResponse"]>;

/**
 * Erro da API (RFC 7807, ApiExceptionHandler). Não está no OpenAPI: os campos são os do ProblemDetail do
 * Spring mais `codigo` (o motivo estável) e, em erro de validação, `campos`.
 */
export const problemSchema = z.object({
  type: z.string().optional(),
  title: z.string().optional(),
  status: z.number().int(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  codigo: z.string().optional(),
  campos: z.array(z.object({ campo: z.string(), mensagem: z.string() })).optional(),
});

export type MealDto = z.infer<typeof mealSchema>;
export type PerfilDto = z.infer<typeof perfilSchema>;
export type RestauranteDto = z.infer<typeof restauranteSchema>;
export type RestauranteResumoDto = z.infer<typeof restauranteResumoSchema>;
export type RestauranteResumidoDto = z.infer<typeof restauranteResumidoSchema>;
export type ComentarioDto = z.infer<typeof comentarioSchema>;
export type ContaDto = z.infer<typeof contaSchema>;
export type FotoEnviadaDto = z.infer<typeof fotoEnviadaSchema>;
export type Problem = z.infer<typeof problemSchema>;
