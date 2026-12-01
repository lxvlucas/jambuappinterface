// Tempo curto do cabeçalho do card ("· 3h"). Ainda sem teste: candidato a seam.
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

export function timeAgo(createdAt: string, now: number = Date.now()): string {
  const elapsed = now - Date.parse(createdAt);
  if (!Number.isFinite(elapsed) || elapsed < minute) return "agora";
  if (elapsed < hour) return `${Math.floor(elapsed / minute)}min`;
  if (elapsed < day) return `${Math.floor(elapsed / hour)}h`;
  if (elapsed < 7 * day) return `${Math.floor(elapsed / day)}d`;
  return new Date(createdAt).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
}
