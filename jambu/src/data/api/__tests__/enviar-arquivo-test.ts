import { z } from "zod";
import { criarCliente } from "@/data/api/cliente";
import { anexarArquivo } from "@/data/api/parte-arquivo";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

// O File do expo-file-system é nativo: no Jest, um substituto que só guarda o endereço.
jest.mock("expo-file-system", () => ({
  File: class ArquivoNativoFalso {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
  },
}));

const API = "https://api.jambu.test";
const FOTO = { uri: "file:///data/cache/ImageManipulator/a.jpg", nome: "foto.jpg", tipo: "image/jpeg" };

// SDK 58: o fetch global do Android é o expo/fetch, que não aceita a parte { uri, name, type } do React Native
// (lança antes de enviar, e o app mostrava "sem conexão"). A foto vai como File do expo-file-system.
describe("envio de arquivo", () => {
  it("anexarArquivo: File do expo-file-system no endereço da foto, não o objeto { uri }", async () => {
    const form = new FormData();
    const append = jest.spyOn(form, "append");
    await anexarArquivo(form, "arquivo", FOTO);
    const parte = append.mock.calls[0]?.[1] as unknown as { uri: string };
    expect(parte.constructor.name).not.toBe("Object");
    expect(parte.uri).toBe(FOTO.uri);
  });

  it("enviarArquivo manda essa parte no campo `arquivo` do multipart", async () => {
    const api = criarFetchFalso(API);
    api.responder("POST /api/fotos", { status: 201, corpo: { id: "f1" } });
    const corpos: unknown[] = [];
    const fetchQueGuarda = ((url: string, init: RequestInit) => {
      corpos.push(init.body);
      return api.fetch(url, init);
    }) as unknown as typeof fetch;
    const cliente = criarCliente({
      apiUrl: API,
      fetch: fetchQueGuarda,
      sessao: { tokenDeAcesso: async () => "t", descartarAcesso: () => {} },
    });

    // O FormData do Jest é o do Node (sem partes { uri }): olha o que o cliente coloca nele.
    const append = jest.spyOn(FormData.prototype, "append");
    await cliente.enviarArquivo("/api/fotos", FOTO, z.object({ id: z.string() }));

    expect(corpos[0]).toBeInstanceOf(FormData);
    expect(append).toHaveBeenCalledTimes(1);
    const [campo, parte] = append.mock.calls[0] as [string, unknown];
    expect(campo).toBe("arquivo");
    expect((parte as { constructor: { name: string } }).constructor.name).toBe("ArquivoNativoFalso");
    expect((parte as { uri: string }).uri).toBe(FOTO.uri);
    append.mockRestore();
  });
});
