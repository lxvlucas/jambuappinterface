import { File } from "expo-file-system";
import type { ArquivoLocal } from "./cliente";

/**
 * Parte do multipart para um arquivo do aparelho. No SDK 58 o fetch global do Android/iOS é o expo/fetch, que não
 * aceita a parte { uri, name, type } do React Native (lança antes de enviar). O File do expo-file-system é o caminho
 * documentado: o expo/fetch lê os bytes e usa o nome e o tipo do próprio arquivo (a foto recortada é um .jpg).
 */
export function parteDoArquivo(arquivo: ArquivoLocal): Blob {
  return new File(arquivo.uri) as unknown as Blob;
}
