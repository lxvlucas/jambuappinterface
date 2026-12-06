import { File } from "expo-file-system";
import type { ArquivoLocal } from "./cliente";

/**
 * Anexa um arquivo do aparelho ao multipart. No SDK 58 o fetch global do Android/iOS é o expo/fetch, que não aceita a
 * parte { uri, name, type } do React Native (lança antes de enviar). O File do expo-file-system é o caminho
 * documentado: o expo/fetch lê os bytes e usa o nome e o tipo do próprio arquivo (a foto recortada é um .jpg).
 * Assíncrona para ter a mesma assinatura da web (parte-arquivo.web.ts), que precisa ler os bytes antes.
 */
export async function anexarArquivo(form: FormData, campo: string, arquivo: ArquivoLocal) {
  form.append(campo, new File(arquivo.uri) as unknown as Blob);
}
