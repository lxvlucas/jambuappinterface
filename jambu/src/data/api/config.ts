// URL da API. EXPO_PUBLIC_* entra no bundle na hora do build e só é trocada se for lida exatamente como
// `process.env.EXPO_PUBLIC_API_URL` (doc do Expo SDK 58). Não é segredo: fica visível no app.
const LOCAIS = new Set(["localhost", "127.0.0.1", "10.0.2.2"]);

/**
 * Valida a URL: https sempre; http só para a máquina local ou o emulador Android (10.0.2.2) em
 * desenvolvimento. Devolve sem barra final.
 */
export function resolverApiUrl(valor: string | undefined, dev: boolean): string {
  const bruto = valor?.trim();
  if (!bruto) {
    throw new Error("Defina EXPO_PUBLIC_API_URL (ex.: no arquivo .env do app) com a URL https da API.");
  }
  let url: URL;
  try {
    url = new URL(bruto);
  } catch {
    throw new Error("EXPO_PUBLIC_API_URL não é uma URL válida; use https://…");
  }
  const local = dev && url.protocol === "http:" && LOCAIS.has(url.hostname);
  if (url.protocol !== "https:" && !local) {
    throw new Error("EXPO_PUBLIC_API_URL precisa ser https (http só para localhost/emulador em desenvolvimento).");
  }
  return bruto.replace(/\/+$/, "");
}

/** URL da API deste build. */
export const apiUrl = () => resolverApiUrl(process.env.EXPO_PUBLIC_API_URL, __DEV__);
