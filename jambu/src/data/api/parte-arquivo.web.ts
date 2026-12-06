import type { ArquivoLocal } from "./cliente";

/**
 * Web: o FormData é o do navegador, que só aceita Blob/File (um objeto { uri } virava o texto "[object Object]" e a
 * API respondia 400). Lê os bytes do endereço local (blob: ou data: do seletor/recorte) e anexa com nome e tipo.
 */
export async function anexarArquivo(form: FormData, campo: string, arquivo: ArquivoLocal, buscar: typeof fetch = fetch) {
  const lido = await (await buscar(arquivo.uri)).blob();
  const blob = lido.type ? lido : new Blob([lido], { type: arquivo.tipo });
  form.append(campo, blob, arquivo.nome);
}
