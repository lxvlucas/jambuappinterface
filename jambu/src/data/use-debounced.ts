import { useEffect, useState } from "react";

/** O valor depois de `ms` sem mudar (para não chamar a API a cada tecla). */
export function useDebounced<T>(valor: T, ms: number): T {
  const [atual, setAtual] = useState(valor);
  useEffect(() => {
    const espera = setTimeout(() => setAtual(valor), ms);
    return () => clearTimeout(espera);
  }, [valor, ms]);
  return atual;
}
