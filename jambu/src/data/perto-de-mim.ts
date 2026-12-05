// Regras do "Você está aqui?" (E4) sem React, para testar sem tela. O hook fica em review-queries.ts.
import type { Restaurant } from "@/domain/jambu";

export type EstadoPerto = "oculto" | "pedir" | "carregando" | "lista" | "vazio";

/** O que a query dos lugares diz. `data` null: sem ponto (negou no diálogo, só aproximada ou GPS indisponível). */
type Lugares = { isPending: boolean; isFetching: boolean; isError: boolean; data: Restaurant[] | null | undefined };

export function estadoPerto({ permissao, pedido, lugares }: {
  permissao: "concedida" | "pedir" | "negada" | undefined;
  pedido: boolean;
  lugares: Lugares;
}): EstadoPerto {
  if (permissao === "pedir" && !pedido) return "pedir";
  const ativo = permissao === "concedida" || (permissao === "pedir" && pedido);
  if (!ativo || lugares.isError) return "oculto";
  // Tocar de novo depois de negar: o resultado antigo (null) fica no cache enquanto pergunta outra vez.
  if (lugares.isPending || (lugares.isFetching && !lugares.data)) return "carregando";
  if (!lugares.data) return "oculto";
  return lugares.data.length > 0 ? "lista" : "vazio";
}

const CINCO_MIN = 5 * 60 * 1000;

/** Lugares achados valem 5 min (não liga o GPS a cada abertura); sem ponto não vale nada: o próximo toque pergunta. */
export const validadeDosLugares = (data: Restaurant[] | null | undefined) => (data ? CINCO_MIN : 0);
