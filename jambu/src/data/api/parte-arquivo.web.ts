import type { ArquivoLocal } from "./cliente";

/** Web: mantém a parte { uri, name, type } de antes (o fetch do navegador não é o expo/fetch). */
export function parteDoArquivo(arquivo: ArquivoLocal): Blob {
  return { uri: arquivo.uri, name: arquivo.nome, type: arquivo.tipo } as unknown as Blob;
}
