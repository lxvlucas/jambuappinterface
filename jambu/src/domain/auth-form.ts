// Regras dos formulários de entrada e cadastro, iguais às da API (CadastroRequest/LoginRequest):
// username [a-zA-Z0-9_]{3,30}, e-mail até 254, senha de 12 a 128. O botão só acende com tudo
// válido, e o motivo aparece perto dele (Figma "Jambu / Botão": nunca só desabilitar).

/** A API exige 12 (CadastroRequest.senha). O Figma ainda diz 8: o texto de ajuda segue a API. */
export const passwordMinLength = 12;
const passwordMaxLength = 128;
const emailMaxLength = 254;

export type FormCheck = { canSubmit: boolean; reason: string | null };

const ok: FormCheck = { canSubmit: true, reason: null };
const blocked = (reason: string | null): FormCheck => ({ canSubmit: false, reason });

/** Formato simples (algo@dominio.tld, sem espaços); a confirmação real é o link por e-mail. */
export function isEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= emailMaxLength && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** O "@" do começo é só visual: o campo mostra "@lucas", a API recebe "lucas". */
export const normalizeUsername = (value: string) => value.trim().replace(/^@/, "");

/** Erro do nome de usuário enquanto digita; vazio não acusa nada (ainda não digitou). */
export function usernameError(value: string): string | null {
  const username = normalizeUsername(value);
  if (!username) return null;
  if (!/^[a-zA-Z0-9_]+$/.test(username)) return "Use só letras, números e _.";
  if (username.length < 3 || username.length > 30) return "Use de 3 a 30 caracteres.";
  return null;
}

/** Entrar: a API aceita e-mail ou nome de usuário (identificador), então só exige preenchido. */
export function loginForm({ email, password }: { email: string; password: string }): FormCheck {
  return email.trim() && password ? ok : blocked(null);
}

export type SignupFields = { name: string; username: string; email: string; password: string };

export function signupForm({ name, username, email, password }: SignupFields): FormCheck {
  if (!name.trim()) return blocked("Preencha seu nome.");
  if (!normalizeUsername(username)) return blocked("Escolha um nome de usuário.");
  const usernameProblem = usernameError(username);
  if (usernameProblem) return blocked(usernameProblem);
  if (!isEmail(email)) return blocked("Confira o e-mail.");
  if (password.length < passwordMinLength || password.length > passwordMaxLength) {
    return blocked(`A senha precisa de pelo menos ${passwordMinLength} caracteres.`);
  }
  return ok;
}

export function recoverForm(email: string): FormCheck {
  return isEmail(email) ? ok : blocked("Confira o e-mail.");
}
