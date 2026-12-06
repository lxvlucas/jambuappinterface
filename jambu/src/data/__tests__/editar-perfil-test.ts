import { criarCliente } from "@/data/api/cliente";
import { BIO_MAX, NOME_MAX, carregarConta, enviarFotoPerfil, salvarPerfil, validarPerfil } from "@/data/api/editar-perfil";
import { criarFetchFalso } from "@/data/auth/__tests__/fake-api";

jest.mock("expo-file-system", () => ({
  File: class ArquivoNativoFalso {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
  },
}));

const API = "https://api.jambu.test";
const CONTA = { id: "eu", username: "lucas", email: "lucas@jambu.test", nome: "Lucas", bio: "" };
const FOTO = {
  id: "f1",
  status: "APROVADA",
  atual: true,
  largura: 1080,
  altura: 1440,
  mensagem: null,
  url: "/api/fotos/f1",
  urlMiniatura: "/api/fotos/f1/miniatura",
  criadaEm: "2026-12-05T12:00:00Z",
  atualizadaEm: "2026-12-05T12:00:00Z",
};

function montar() {
  const api = criarFetchFalso(API);
  const sessao = { tokenDeAcesso: async () => "T", descartarAcesso: () => {} };
  return { api, cliente: criarCliente({ apiUrl: API, fetch: api.fetch, sessao, esperar: async () => {} }) };
}

// Mesmos limites de AtualizarContaRequest: nome obrigatório até 60, bio até 160.
describe("validarPerfil", () => {
  it("nome e bio dentro dos limites: sem erros", () => {
    expect(validarPerfil({ nome: "Lucas", bio: "Doce primeiro." })).toEqual({});
  });

  it("nome vazio ou só espaços: pede o nome", () => {
    expect(validarPerfil({ nome: "   ", bio: "" })).toEqual({ nome: "Escreva seu nome." });
  });

  it("nome com mais de 60 letras (sem contar espaços nas pontas)", () => {
    expect(validarPerfil({ nome: `  ${"a".repeat(NOME_MAX)}  `, bio: "" })).toEqual({});
    expect(validarPerfil({ nome: "a".repeat(NOME_MAX + 1), bio: "" }).nome).toBeDefined();
  });

  it("bio com mais de 160 letras", () => {
    expect(validarPerfil({ nome: "Lucas", bio: "b".repeat(BIO_MAX) })).toEqual({});
    expect(validarPerfil({ nome: "Lucas", bio: "b".repeat(BIO_MAX + 1) }).bio).toBeDefined();
  });
});

describe("editar perfil · API", () => {
  it("carregarConta: GET /api/usuarios/me", async () => {
    const { api, cliente } = montar();
    api.responder("GET /api/usuarios/me", { status: 200, corpo: { ...CONTA, bio: "Oi" } });
    await expect(carregarConta(cliente)).resolves.toEqual({ ...CONTA, bio: "Oi" });
  });

  it("salvarPerfil: PUT com o username e o e-mail atuais, nome e bio novos sem espaços nas pontas", async () => {
    const { api, cliente } = montar();
    const salva = { ...CONTA, nome: "Lucas G", bio: "Doce primeiro." };
    api.responder("PUT /api/usuarios/me", { status: 200, corpo: salva });

    await expect(salvarPerfil(cliente, CONTA, { nome: " Lucas G ", bio: " Doce primeiro. " })).resolves.toEqual(salva);

    expect(api.chamadas).toHaveLength(1);
    expect(api.chamadas[0]).toMatchObject({
      metodo: "PUT",
      corpo: { username: "lucas", email: "lucas@jambu.test", nome: "Lucas G", bio: "Doce primeiro." },
    });
  });

  it("salvarPerfil não chama a API com o formulário inválido", async () => {
    const { api, cliente } = montar();
    await expect(salvarPerfil(cliente, CONTA, { nome: "", bio: "" })).rejects.toThrow();
    expect(api.chamadas).toHaveLength(0);
  });

  it("enviarFotoPerfil: POST multipart em /api/usuarios/me/foto", async () => {
    const { api, cliente } = montar();
    api.responder("POST /api/usuarios/me/foto", { status: 201, corpo: FOTO });

    await expect(enviarFotoPerfil(cliente, "file:///cache/perfil.jpg")).resolves.toMatchObject({ id: "f1" });
    expect(api.chamadas[0]).toMatchObject({ metodo: "POST", url: `${API}/api/usuarios/me/foto` });
  });
});
