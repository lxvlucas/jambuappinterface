import { explicacaoDaApi } from "@/features/review/publish-error";
import { avisar, confirmar } from "@/ui/confirm";
import { showToast } from "@/ui/toast";

/**
 * "Apagar post" dos três pontinhos (só nos próprios posts): pergunta, apaga e avisa. `depois` roda só se apagou
 * (na tela do post, voltar). Se a API recusar, mostra o motivo dela.
 */
export async function perguntarEApagar(mealId: string, apagar: (mealId: string) => Promise<void>, depois?: () => void) {
  const ok = await confirmar({ titulo: "Apagar este post?", mensagem: "Ele sai do feed e do seu perfil. Não dá para desfazer.", acao: "Apagar" });
  if (!ok) return;
  try {
    await apagar(mealId);
  } catch (erro) {
    avisar("Não deu para apagar o post", explicacaoDaApi(erro) ?? "Confira a conexão e tente de novo.");
    return;
  }
  depois?.();
  showToast({ message: "Post apagado.", tone: "success" });
}
