import { ErroApi, ErroRede } from "@/data/api/http";
import { explicacaoDaApi, motivoErroPublicar } from "@/features/review/publish-error";

// A faixa "Não deu para publicar" mostra o motivo curto, para a pessoa (e o suporte) saberem o que houve.
describe("motivoErroPublicar", () => {
  it("API recusou: status e código do ProblemDetail", () => {
    expect(motivoErroPublicar(new ErroApi(400, "requisicao_invalida", "Dados inválidos."))).toBe("400 · requisicao_invalida");
  });

  it("API sem código: só o status", () => {
    expect(motivoErroPublicar(new ErroApi(413, null, "Grande demais."))).toBe("413");
  });

  it("sem resposta do servidor: sem conexão", () => {
    expect(motivoErroPublicar(new ErroRede())).toBe("sem conexão");
  });

  it("falha no próprio app: nome e mensagem, cortada em 80 caracteres", () => {
    const motivo = motivoErroPublicar(new TypeError("x".repeat(200)));
    expect(motivo.startsWith("TypeError: xxx")).toBe(true);
    expect(motivo.length).toBeLessThanOrEqual(80);
  });

  it("algo que nem é Error: erro desconhecido", () => {
    expect(motivoErroPublicar("falhou")).toBe("erro desconhecido");
  });
});

// Recusa da API (4xx com código): o "detail" do ProblemDetail explica em português o que mudar ("A foto deve estar na
// proporção 1:1."). 5xx, 401, rede ou erro do app: nada (o texto genérico fica).
describe("explicacaoDaApi", () => {
  it("400 com código: a mensagem da API", () => {
    expect(explicacaoDaApi(new ErroApi(400, "dados_invalidos", "A foto deve estar na proporção 1:1."))).toBe(
      "A foto deve estar na proporção 1:1.",
    );
  });

  it("5xx, 401, sem código, rede e erro do app: null", () => {
    expect(explicacaoDaApi(new ErroApi(502, "resposta_invalida", "O servidor respondeu algo inesperado."))).toBeNull();
    expect(explicacaoDaApi(new ErroApi(401, "nao_autenticado", "Entre de novo."))).toBeNull();
    expect(explicacaoDaApi(new ErroApi(400, null, "Não foi possível concluir agora."))).toBeNull();
    expect(explicacaoDaApi(new ErroRede())).toBeNull();
    expect(explicacaoDaApi(new TypeError("x"))).toBeNull();
  });
});
