// Contrato comum dos dois jeitos de falar com /api/auth: nativo (refresh no SecureStore, no corpo) e web
// (refresh em cookie HttpOnly, que o JS nunca vê). Cada método faz UMA requisição; retry é da Sessao.
import { normalizeUsername } from "@/domain/auth-form";
import { requisicao } from "@/data/api/http";

/** Access token e quando vence. Fica só em memória. */
export type Acesso = { token: string; expiraEm: string };

export type DadosCadastro = { nome: string; username: string; email: string; senha: string };

export interface CanalAuth {
  /** Cria a conta (rota pública). Devolve o username normalizado, para entrar em seguida. */
  cadastrar(dados: DadosCadastro): Promise<string>;
  login(identificador: string, senha: string): Promise<Acesso>;
  /** Renova com o refresh guardado (nativo) ou o cookie (web). Repetir com o mesmo operacaoId é seguro. */
  refresh(operacaoId: string): Promise<Acesso>;
  /** Revoga a sessão no servidor (best effort: quem chama ignora falha). */
  logout(): Promise<void>;
  /** Há sessão para restaurar ao abrir o app? (nativo: refresh guardado; web: marca sem segredo) */
  temSessaoGuardada(): Promise<boolean>;
  /** Apaga o que o aparelho guarda da sessão. */
  esquecer(): Promise<void>;
}

/** Cadastro é igual nos dois canais (rota pública, sem cookie). */
export async function cadastrarConta(fetchFn: typeof fetch, apiUrl: string, dados: DadosCadastro): Promise<string> {
  const username = normalizeUsername(dados.username);
  await requisicao(fetchFn, `${apiUrl}/api/auth/cadastro`, {
    metodo: "POST",
    corpo: { username, email: dados.email.trim(), nome: dados.nome.trim(), senha: dados.senha },
  });
  return username;
}
