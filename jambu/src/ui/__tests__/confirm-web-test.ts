import { confirmar, escolher } from "@/ui/confirm.web";

// Na web o Alert.alert do React Native com botões não mostra nada (o "Remover prato?" não fazia nada no Safari).
// Lá a confirmação é a do navegador (window.confirm).
describe("confirmação · web", () => {
  // O Jest roda sem navegador: um confirm falso no lugar do window.confirm.
  const original = globalThis.confirm;
  let confirm: jest.Mock<boolean, [message?: string]>;
  beforeEach(() => {
    confirm = jest.fn<boolean, [message?: string]>();
    globalThis.confirm = confirm;
  });
  afterEach(() => {
    globalThis.confirm = original;
  });

  it("confirmar: pergunta com título e mensagem; OK resolve true", async () => {
    confirm.mockReturnValue(true);
    await expect(confirmar({ titulo: "Remover prato?", mensagem: "O prato e a foto saem desta avaliação.", acao: "Remover" })).resolves.toBe(true);
    expect(confirm).toHaveBeenCalledWith("Remover prato?\n\nO prato e a foto saem desta avaliação.");
  });

  it("confirmar: Cancelar resolve false", async () => {
    confirm.mockReturnValue(false);
    await expect(confirmar({ titulo: "Remover prato?", acao: "Remover" })).resolves.toBe(false);
    expect(confirm).toHaveBeenCalledWith("Remover prato?");
  });

  it("escolher: pergunta opção por opção e faz a primeira aceita", () => {
    const trocar = jest.fn();
    const remover = jest.fn();
    confirm.mockReturnValueOnce(false).mockReturnValueOnce(true);

    escolher("Capa da lista", [
      { texto: "Trocar foto", acao: trocar },
      { texto: "Remover foto", destrutiva: true, acao: remover },
    ]);

    expect(confirm).toHaveBeenNthCalledWith(1, "Capa da lista\n\nTrocar foto?");
    expect(confirm).toHaveBeenNthCalledWith(2, "Capa da lista\n\nRemover foto?");
    expect(trocar).not.toHaveBeenCalled();
    expect(remover).toHaveBeenCalledTimes(1);
  });

  it("escolher: tudo cancelado não faz nada", () => {
    const trocar = jest.fn();
    confirm.mockReturnValue(false);
    escolher("Capa da lista", [{ texto: "Trocar foto", acao: trocar }]);
    expect(trocar).not.toHaveBeenCalled();
  });
});
