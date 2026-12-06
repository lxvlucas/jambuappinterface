import { ErroApi, ErroRede } from "@/data/api/http";
import { motivoErroPublicar } from "@/features/review/publish-error";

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
