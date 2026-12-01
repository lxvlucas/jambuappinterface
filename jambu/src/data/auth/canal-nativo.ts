// Canal do app Android/iOS: POST /api/auth/login|refresh|logout com o refresh no corpo. O refresh vive no
// armazém (SecureStore); o access volta para a Sessao, que o mantém só em memória.
import { ErroApi, requisicao } from "@/data/api/http";
import { sessaoSchema } from "@/data/api/schemas";
import { CHAVE_REFRESH, type Armazem } from "./armazem";
import { cadastrarConta, type Acesso, type CanalAuth } from "./canal";

type Config = { apiUrl: string; fetch: typeof fetch; armazem: Armazem };

export function criarCanalNativo({ apiUrl, fetch: fetchFn, armazem }: Config): CanalAuth {
  const guardar = async (json: unknown): Promise<Acesso> => {
    const sessao = sessaoSchema.parse(json);
    await armazem.gravar(CHAVE_REFRESH, sessao.refreshToken);
    return { token: sessao.token, expiraEm: sessao.expiraEm };
  };
  return {
    cadastrar: (dados) => cadastrarConta(fetchFn, apiUrl, dados),
    async login(identificador, senha) {
      return guardar(await requisicao(fetchFn, `${apiUrl}/api/auth/login`, { metodo: "POST", corpo: { identificador, senha } }));
    },
    async refresh(operacaoId) {
      const refreshToken = await armazem.ler(CHAVE_REFRESH);
      if (!refreshToken) throw new ErroApi(401, "refresh_invalido", "Entre novamente para continuar.");
      return guardar(await requisicao(fetchFn, `${apiUrl}/api/auth/refresh`, { metodo: "POST", corpo: { refreshToken, operacaoId } }));
    },
    async logout() {
      const refreshToken = await armazem.ler(CHAVE_REFRESH);
      if (refreshToken) await requisicao(fetchFn, `${apiUrl}/api/auth/logout`, { metodo: "POST", corpo: { refreshToken } });
    },
    async temSessaoGuardada() {
      return (await armazem.ler(CHAVE_REFRESH)) !== null;
    },
    async esquecer() {
      await armazem.apagar(CHAVE_REFRESH);
    },
  };
}
