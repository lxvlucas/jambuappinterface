import type { JambuNotification } from "@/domain/jambu";
import { people } from "./fixtures";

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const person = (id: string) => people.find((item) => item.id === id)!;

/**
 * Notificações de exemplo para os meus posts (usr-01), com horários relativos a `now` para
 * "Hoje" e "Esta semana" não envelhecerem. Cobre o quadro do Figma: curtida, comentário,
 * novo seguidor (seguir de volta / seguindo), curtidas agrupadas e resposta.
 */
export function fixtureNotifications(now: number): JambuNotification[] {
  const at = (ms: number) => new Date(now - ms).toISOString();
  const groupLikers = ["usr-05", "usr-02", "usr-03", "usr-04", "usr-06", "usr-08", "usr-10"];
  return [
    { id: "ntf-01", kind: "like", actor: person("usr-05"), createdAt: at(2 * minute), read: false, mealId: "meal-001" },
    {
      id: "ntf-02",
      kind: "comment",
      actor: person("usr-09"),
      createdAt: at(hour),
      read: false,
      mealId: "meal-009",
      text: "O temaki de lá é outro nível, tem que provar o de salmão maçaricado.",
    },
    { id: "ntf-03", kind: "follow", actor: person("usr-07"), createdAt: at(3 * hour), read: false },
    ...groupLikers.map(
      (id, index): JambuNotification => ({
        id: `ntf-1${index}`,
        kind: "like",
        actor: person(id),
        createdAt: at(3 * day + index * hour),
        read: true,
        mealId: "meal-010",
      }),
    ),
    { id: "ntf-04", kind: "reply", actor: person("usr-06"), createdAt: at(4 * day), read: true, mealId: "meal-001" },
    { id: "ntf-05", kind: "follow", actor: person("usr-02"), createdAt: at(6 * day), read: true },
    { id: "ntf-06", kind: "like", actor: person("usr-11"), createdAt: at(12 * day), read: true, mealId: "meal-009" },
  ];
}
