import type { JambuNotification, Person } from "@/domain/jambu";
import { notificationSections, notificationText, shortTimeAgo, type NotificationRow } from "@/domain/notifications";

// Datas locais: "hoje" e "esta semana" dependem do fuso de quem usa o app.
const now = new Date(2026, 10, 9, 15, 0).getTime();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe("tempo curto das notificações", () => {
  it("minutos, horas, dias e semanas", () => {
    expect(shortTimeAgo(ago(0.5), now)).toBe("agora");
    expect(shortTimeAgo(ago(2), now)).toBe("2 min");
    expect(shortTimeAgo(ago(59), now)).toBe("59 min");
    expect(shortTimeAgo(ago(60), now)).toBe("1 h");
    expect(shortTimeAgo(ago(23 * 60 + 59), now)).toBe("23 h");
    expect(shortTimeAgo(ago(3 * 24 * 60), now)).toBe("3 d");
    expect(shortTimeAgo(ago(15 * 24 * 60), now)).toBe("2 sem");
  });

  it("depois de 4 semanas mostra o dia e o mês", () => {
    expect(shortTimeAgo(new Date(2026, 8, 12, 10).toISOString(), now)).toBe("12 set");
  });
});

const person = (id: string): Person => ({ id, name: id, username: `@${id}`, avatarUrl: "", bio: "" });
const note = (id: string, minutes: number, extra: Partial<JambuNotification> = {}): JambuNotification => ({
  id,
  kind: "like",
  actor: person(`p-${id}`),
  createdAt: ago(minutes),
  read: false,
  mealId: "meal-1",
  ...extra,
});
const daysAgo = (days: number) => days * 24 * 60;

describe("seções das notificações", () => {
  it("separa em Hoje, Esta semana e Antes, da mais nova para a mais antiga", () => {
    const sections = notificationSections(
      [
        note("velha", daysAgo(10), { kind: "follow" }),
        note("ontem", daysAgo(1), { kind: "follow" }),
        note("agora", 2, { kind: "follow" }),
        note("manha", 6 * 60, { kind: "follow" }),
      ],
      now,
    );
    expect(sections.map((section) => [section.title, section.rows.map((row) => row.id)])).toEqual([
      ["Hoje", ["agora", "manha"]],
      ["Esta semana", ["ontem"]],
      ["Antes", ["velha"]],
    ]);
  });

  it("junta curtidas no mesmo post e na mesma seção, contando as outras pessoas", () => {
    const [today] = notificationSections([note("a", 5), note("b", 30), note("c", 90), note("d", 10, { mealId: "meal-2" })], now);
    expect(today!.rows.map((row) => [row.id, row.actor.id, row.others])).toEqual([
      ["a", "p-a", 2],
      ["d", "p-d", 0],
    ]);
  });

  it("curtidas de seções diferentes não se juntam", () => {
    const sections = notificationSections([note("hoje", 5), note("semana", daysAgo(3))], now);
    expect(sections.map((section) => section.rows[0]!.others)).toEqual([0, 0]);
  });

  it("o grupo fica não lido se alguma curtida dele não foi lida", () => {
    const [today] = notificationSections([note("a", 5, { read: true }), note("b", 30)], now);
    expect(today!.rows[0]!.read).toBe(false);
  });
});

describe("texto da notificação", () => {
  const row = (extra: Partial<NotificationRow>): NotificationRow => ({
    ...note("n", 5),
    actor: { ...person("x"), username: "@carmy" },
    others: 0,
    ...extra,
  });

  it("curtida, sozinha ou agrupada (o @ não aparece)", () => {
    expect(notificationText(row({}), "Petit Four")).toEqual({ who: "carmy", what: " curtiu sua avaliação de Petit Four." });
    expect(notificationText(row({ others: 1 }), "Ikemen Ramen")).toEqual({
      who: "carmy e outra pessoa",
      what: " curtiram sua avaliação de Ikemen Ramen.",
    });
    expect(notificationText(row({ others: 11 }), "Ikemen Ramen").who).toBe("carmy e outras 11 pessoas");
  });

  it("comentário, resposta e novo seguidor", () => {
    expect(notificationText(row({ kind: "comment", text: "Tem que provar o de pistache." }), "Petit Four").what).toBe(
      " comentou: “Tem que provar o de pistache.”",
    );
    expect(notificationText(row({ kind: "reply" }), "Al’s Beef").what).toBe(" respondeu ao seu comentário em Al’s Beef.");
    expect(notificationText(row({ kind: "follow", mealId: undefined }), null).what).toBe(" começou a seguir você.");
  });
});
