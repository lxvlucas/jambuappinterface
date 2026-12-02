import { carregarNotificacoes } from "@/data/notification-queries";

describe("notificações (ainda sem rota na API)", () => {
  it("estado vazio honesto: nenhuma notificação de exemplo e sem ponto verde", async () => {
    await expect(carregarNotificacoes()).resolves.toEqual({ sections: [], unread: false });
  });
});
