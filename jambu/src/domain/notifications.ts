// Regras das notificações (Figma "Notificações · iOS · lista").
import type { JambuNotification } from "./jambu";

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "agora", "2 min", "1 h", "3 d", "2 sem"; depois de 4 semanas, "12 set". */
export function shortTimeAgo(iso: string, now: number): string {
  const time = Date.parse(iso);
  const elapsed = Math.max(0, now - time);
  if (elapsed < minute) return "agora";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)} min`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)} h`;
  if (elapsed < 7 * day) return `${Math.floor(elapsed / day)} d`;
  if (elapsed < 28 * day) return `${Math.floor(elapsed / (7 * day))} sem`;
  const date = new Date(time);
  return `${date.getDate()} ${months[date.getMonth()]}`;
}

/** Uma linha da tela: uma notificação, ou várias curtidas no mesmo post juntas ("carmy e outras 11 pessoas"). */
export type NotificationRow = Omit<JambuNotification, "read"> & {
  /** Quantas pessoas além de `actor` (só curtidas agrupadas; senão 0). */
  others: number;
  read: boolean;
};
export type NotificationSection = { title: "Hoje" | "Esta semana" | "Antes"; rows: NotificationRow[] };

const startOfDay = (time: number) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

function sectionOf(time: number, now: number): NotificationSection["title"] {
  if (time >= startOfDay(now)) return "Hoje";
  return now - time < 7 * day ? "Esta semana" : "Antes";
}

/**
 * Seções Hoje · Esta semana · Antes (dia do calendário local), da mais nova para a mais antiga.
 * Curtidas no mesmo post e na mesma seção viram uma linha só, com quem curtiu por último na frente;
 * ela fica não lida se alguma das curtidas não foi lida. Seções vazias somem.
 */
export function notificationSections(notifications: readonly JambuNotification[], now: number): NotificationSection[] {
  const sorted = [...notifications].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const sections: NotificationSection[] = [];
  const likeRows = new Map<string, NotificationRow>();
  for (const item of sorted) {
    const title = sectionOf(Date.parse(item.createdAt), now);
    let section = sections.find((current) => current.title === title);
    if (!section) {
      section = { title, rows: [] };
      sections.push(section);
    }
    const groupKey = item.kind === "like" && item.mealId ? `${title}:${item.mealId}` : null;
    const group = groupKey ? likeRows.get(groupKey) : undefined;
    if (group) {
      group.others += 1;
      group.read = group.read && item.read;
      continue;
    }
    const row: NotificationRow = { ...item, others: 0 };
    section.rows.push(row);
    if (groupKey) likeRows.set(groupKey, row);
  }
  return sections;
}

/**
 * Texto da linha em duas partes: `who` em negrito (sem o @, como no Figma) e `what` normal.
 * `place` é o restaurante do post (curtida, comentário, resposta).
 */
export function notificationText(row: NotificationRow, place: string | null): { who: string; what: string } {
  const name = row.actor.username.replace(/^@/, "");
  const who = row.others === 0 ? name : row.others === 1 ? `${name} e outra pessoa` : `${name} e outras ${row.others} pessoas`;
  const where = place ?? "um post";
  switch (row.kind) {
    case "like":
      return { who, what: ` ${row.others === 0 ? "curtiu" : "curtiram"} sua avaliação de ${where}.` };
    case "comment":
      return { who, what: row.text ? ` comentou: “${row.text}”` : ` comentou sua avaliação de ${where}.` };
    case "reply":
      return { who, what: ` respondeu ao seu comentário em ${where}.` };
    case "follow":
      return { who, what: " começou a seguir você." };
  }
}
