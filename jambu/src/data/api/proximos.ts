// "Você está aqui?" (E4): até 3 restaurantes do catálogo perto do aparelho. O ponto vai só no corpo do POST;
// a API não grava nem loga. Só o banco: nenhuma chamada ao Google.
import type { Restaurant } from "@/domain/jambu";
import type { ClienteApi } from "./cliente";
import { restaurantFromResponse } from "./mappers";
import { proximosSchema } from "./schemas";

const MAXIMO = 3;

export async function buscarProximos(
  cliente: ClienteApi,
  ponto: { latitude: number; longitude: number },
): Promise<Restaurant[]> {
  const resposta = await cliente.escrever(
    "/api/restaurantes/proximos",
    { metodo: "POST", corpo: { latitude: ponto.latitude, longitude: ponto.longitude } },
    proximosSchema,
  );
  return resposta.itens.slice(0, MAXIMO).map((item) => restaurantFromResponse(item.restaurante));
}
