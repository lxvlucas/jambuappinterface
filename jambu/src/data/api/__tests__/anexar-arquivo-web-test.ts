import { anexarArquivo } from "@/data/api/parte-arquivo.web";

// Na web o FormData é o do navegador: um objeto { uri, name, type } virava o texto "[object Object]" e a API
// respondia 400 requisicao_invalida (sem a parte `arquivo`). A foto precisa ir como Blob, com nome de arquivo.
describe("anexarArquivo · web", () => {
  const FOTO = { uri: "blob:https://jambuapp.com/1234", nome: "foto.jpg", tipo: "image/jpeg" };

  it("lê os bytes do endereço local e anexa um arquivo de verdade, com nome e tipo", async () => {
    const bytes = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });
    const buscar = jest.fn(async () => new Response(bytes));
    const form = new FormData();

    await anexarArquivo(form, "arquivo", FOTO, buscar as unknown as typeof fetch);

    expect(buscar).toHaveBeenCalledWith(FOTO.uri);
    const parte = form.get("arquivo");
    expect(typeof parte).not.toBe("string");
    expect(parte).toBeInstanceOf(Blob);
    expect((parte as File).name).toBe("foto.jpg");
    expect((parte as File).size).toBe(3);
    expect((parte as File).type).toBe("image/jpeg");
  });

  it("sem tipo no Blob lido (data: ou blob: sem tipo): usa o tipo do arquivo", async () => {
    const buscar = jest.fn(async () => new Response(new Blob([new Uint8Array([1, 2])])));
    const form = new FormData();

    await anexarArquivo(form, "arquivo", FOTO, buscar as unknown as typeof fetch);

    expect((form.get("arquivo") as File).type).toBe("image/jpeg");
  });
});
