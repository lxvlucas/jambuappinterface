/** O que a tela faz com a permissão de galeria ou câmera. */
export type AccessState = "checking" | "undetermined" | "granted" | "limited" | "denied" | "blocked" | "unavailable";

/** O mínimo do PermissionResponse do Expo que importa aqui (galeria e câmera têm o mesmo formato). */
type PermissionLike = {
  status: "granted" | "denied" | "undetermined";
  canAskAgain: boolean;
  accessPrivileges?: "all" | "limited" | "none";
};

/**
 * - checking: ainda lendo (não mostre o pedido para não piscar)
 * - undetermined: nunca perguntado → peça na hora
 * - granted / limited: limited = só as fotos que a pessoa liberou (oferecer "Gerenciar")
 * - denied: dá para perguntar de novo → botão "Permitir acesso"
 * - blocked: só pelos Ajustes → "Abrir Ajustes" (na galeria, também o seletor do sistema)
 * - unavailable: a biblioteca recusou até ler a permissão (o Expo Go no Android não dá acesso
 *   total à galeria) → só o seletor do sistema; numa build própria isso não acontece
 */
export function accessState(response: PermissionLike | null | "unavailable"): AccessState {
  if (response === "unavailable") return "unavailable";
  if (!response) return "checking";
  if (response.status === "undetermined") return "undetermined";
  if (response.status === "granted") return response.accessPrivileges === "limited" ? "limited" : "granted";
  return response.canAskAgain ? "denied" : "blocked";
}
