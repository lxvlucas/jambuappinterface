import { ErroApi } from "@/data/api/http";
import { avisar, confirmar } from "@/ui/confirm";
import { showToast } from "@/ui/toast";
import { perguntarEApagar } from "../apagar-post";

jest.mock("@/ui/confirm", () => ({ confirmar: jest.fn(), avisar: jest.fn() }));
jest.mock("@/ui/toast", () => ({ showToast: jest.fn() }));

const confirmarMock = jest.mocked(confirmar);

describe("perguntarEApagar", () => {
  beforeEach(() => jest.clearAllMocks());

  it("pergunta antes; cancelar não apaga", async () => {
    confirmarMock.mockResolvedValue(false);
    const apagar = jest.fn();
    await perguntarEApagar("m1", apagar);
    expect(confirmarMock).toHaveBeenCalledWith(expect.objectContaining({ titulo: "Apagar este post?", acao: "Apagar" }));
    expect(apagar).not.toHaveBeenCalled();
  });

  it("confirmou: apaga, faz o 'depois' (ex.: voltar) e avisa que apagou", async () => {
    confirmarMock.mockResolvedValue(true);
    const apagar = jest.fn().mockResolvedValue(undefined);
    const depois = jest.fn();
    await perguntarEApagar("m1", apagar, depois);
    expect(apagar).toHaveBeenCalledWith("m1");
    expect(depois).toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith({ message: "Post apagado.", tone: "success" });
  });

  it("API recusou: mostra o motivo dela e não faz o 'depois'", async () => {
    confirmarMock.mockResolvedValue(true);
    const apagar = jest.fn().mockRejectedValue(new ErroApi(403, "PROIBIDO", "Não é seu."));
    const depois = jest.fn();
    await perguntarEApagar("m1", apagar, depois);
    expect(depois).not.toHaveBeenCalled();
    expect(avisar).toHaveBeenCalledWith("Não deu para apagar o post", "Não é seu.");
  });

  it("erro sem explicação: pede para tentar de novo", async () => {
    confirmarMock.mockResolvedValue(true);
    await perguntarEApagar("m1", jest.fn().mockRejectedValue(new Error("x")));
    expect(avisar).toHaveBeenCalledWith("Não deu para apagar o post", "Confira a conexão e tente de novo.");
  });
});
