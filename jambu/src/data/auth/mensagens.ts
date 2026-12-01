// Erro de login/cadastro → o que o formulário mostra. Nunca repassa mensagem interna (exceção, stack):
// só o `detail` que a própria API escreveu para o usuário, em erro de validação.
import { ErroApi, ErroRede } from "@/data/api/http";

export type ResultadoEnvio = "ok" | "invalid" | { erro: string };

export function resultadoDoEnvio(erro: unknown, acao: "entrar" | "cadastrar"): Exclude<ResultadoEnvio, "ok"> {
  if (erro instanceof ErroRede) return { erro: "Sem conexão com o servidor. Tente de novo." };
  if (erro instanceof ErroApi) {
    // Figma "Login · 03": a tela marca a senha e não diz qual dos dois errou.
    if (acao === "entrar" && erro.status === 401) return "invalid";
    if (erro.status === 429) return { erro: "Muitas tentativas. Aguarde alguns minutos." };
    // A API ainda não diz qual campo conflitou (backlog P2).
    if (acao === "cadastrar" && erro.status === 409) return { erro: "Esse nome de usuário ou e-mail já está em uso." };
    if (erro.status === 400) return { erro: erro.message };
  }
  return { erro: "Não foi possível concluir agora. Tente de novo." };
}
