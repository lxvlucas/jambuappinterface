// Sessão do app (P0-8): o único lugar que sabe de tokens. As telas e o cliente de dados só pedem
// `tokenDeAcesso()` e ouvem o estado. Regras do contrato da API (docs/sessoes-persistentes.md):
// - access só em memória; refresh no armazém do canal (SecureStore no nativo, cookie HttpOnly na web);
// - renovação single-flight: várias chamadas simultâneas esperam a mesma renovação;
// - cada renovação tem um operacaoId guardado ANTES de enviar: falha de rede, 409 renovacao_concorrente ou o
//   app fechado no meio repetem com o MESMO id (nunca um novo), e a API devolve a mesma resposta;
// - 401 na renovação encerra a sessão (motivo "expirou") e o guard da navegação volta ao login.
import { ErroApi, ErroRede } from "@/data/api/http";
import { CHAVE_OPERACAO, type Armazem } from "./armazem";
import type { Acesso, CanalAuth, DadosCadastro } from "./canal";

export type EstadoSessao = "carregando" | "entrou" | "saiu";
export type MotivoSaida = "expirou" | null;

/** Pediram o token sem sessão (nunca entrou, saiu ou a sessão expirou). */
export class SessaoEncerrada extends Error {
  constructor() {
    super("Entre para continuar.");
    this.name = "SessaoEncerrada";
  }
}

const MARGEM_MS = 30_000;
const TENTATIVAS = 4;
const espera = (tentativa: number) => 500 * 2 ** tentativa;

type Config = {
  canal: CanalAuth;
  armazem: Armazem;
  novoId: () => string;
  agora?: () => number;
  esperar?: (ms: number) => Promise<void>;
};

export type Sessao = ReturnType<typeof criarSessao>;

export function criarSessao({
  canal,
  armazem,
  novoId,
  agora = Date.now,
  esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: Config) {
  let estado: EstadoSessao = "carregando";
  let motivo: MotivoSaida = null;
  let acesso: Acesso | null = null;
  let renovando: Promise<string> | null = null;
  // Muda a cada saída/encerramento: uma renovação que termina depois de "Sair" não pode ressuscitar a sessão.
  let geracao = 0;
  const ouvintes = new Set<() => void>();

  const mudar = (novo: EstadoSessao, novoMotivo: MotivoSaida) => {
    if (novo === estado && novoMotivo === motivo) return;
    estado = novo;
    motivo = novoMotivo;
    ouvintes.forEach((ouvinte) => ouvinte());
  };

  const encerrar = async (novoMotivo: MotivoSaida) => {
    geracao++;
    acesso = null;
    await canal.esquecer();
    await armazem.apagar(CHAVE_OPERACAO);
    mudar("saiu", novoMotivo);
  };

  const comecar = async (novo: Acesso) => {
    acesso = novo;
    await armazem.apagar(CHAVE_OPERACAO);
    mudar("entrou", null);
  };

  const renovar = async (): Promise<string> => {
    const minhaGeracao = geracao;
    let operacaoId = await armazem.ler(CHAVE_OPERACAO);
    if (!operacaoId) {
      operacaoId = novoId();
      await armazem.gravar(CHAVE_OPERACAO, operacaoId);
    }
    let ultimo: unknown = new ErroRede();
    for (let tentativa = 0; tentativa < TENTATIVAS; tentativa++) {
      try {
        const novo = await canal.refresh(operacaoId);
        if (minhaGeracao !== geracao) {
          // Saiu enquanto renovava: o canal já gravou o refresh novo; o aparelho esquece de novo.
          await canal.esquecer();
          throw new SessaoEncerrada();
        }
        acesso = novo;
        await armazem.apagar(CHAVE_OPERACAO);
        return novo.token;
      } catch (erro) {
        if (erro instanceof SessaoEncerrada) throw erro;
        if (minhaGeracao !== geracao) throw new SessaoEncerrada();
        if (erro instanceof ErroApi && erro.status === 401) {
          await encerrar("expirou");
          throw new SessaoEncerrada();
        }
        const repetivel =
          erro instanceof ErroRede ||
          (erro instanceof ErroApi && (erro.codigo === "renovacao_concorrente" || erro.status >= 500));
        if (!repetivel) throw erro;
        ultimo = erro;
        if (tentativa < TENTATIVAS - 1) await esperar(espera(tentativa));
      }
    }
    throw ultimo;
  };

  return {
    estado: () => estado,
    motivo: () => motivo,
    /** Avisa a cada mudança de estado/motivo. Devolve a função para parar de ouvir. */
    assinar(ouvinte: () => void) {
      ouvintes.add(ouvinte);
      return () => {
        ouvintes.delete(ouvinte);
      };
    },
    /** Ao abrir o app: com sessão guardada entra na hora (renova só quando precisar do token). */
    async restaurar() {
      mudar((await canal.temSessaoGuardada()) ? "entrou" : "saiu", null);
    },
    async entrar(identificador: string, senha: string) {
      await comecar(await canal.login(identificador.trim(), senha));
    },
    async cadastrar(dados: DadosCadastro) {
      const username = await canal.cadastrar(dados);
      await comecar(await canal.login(username, dados.senha));
    },
    /** Sai no servidor quando der; no aparelho, sempre. */
    async sair() {
      try {
        await canal.logout();
      } catch {
        // Sem rede ou sessão já revogada: o aparelho esquece do mesmo jeito.
      }
      await encerrar(null);
    },
    /**
     * A API recusou este access (401): esquece-o para o próximo `tokenDeAcesso()` renovar. Só descarta se ainda
     * for o atual: outra chamada pode já ter renovado.
     */
    descartarAcesso(token: string) {
      if (acesso?.token === token) acesso = null;
    },
    /** Access token válido por pelo menos 30 s; renova (uma vez só) quando preciso. */
    async tokenDeAcesso(): Promise<string> {
      if (estado !== "entrou") throw new SessaoEncerrada();
      if (acesso && Date.parse(acesso.expiraEm) - agora() > MARGEM_MS) return acesso.token;
      renovando ??= renovar().finally(() => {
        renovando = null;
      });
      return renovando;
    },
  };
}
