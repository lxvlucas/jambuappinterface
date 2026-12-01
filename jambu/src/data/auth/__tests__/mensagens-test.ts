import { ErroApi, ErroRede } from "@/data/api/http";
import { resultadoDoEnvio } from "@/data/auth/mensagens";

describe("resultadoDoEnvio · erro da API → o que o formulário mostra", () => {
  it("credenciais erradas viram o estado 'inválido' que a tela já tem (sem dizer qual errou)", () => {
    expect(resultadoDoEnvio(new ErroApi(401, "credenciais_invalidas", "Credenciais inválidas."), "entrar")).toBe("invalid");
  });

  it("muitas tentativas, cadastro repetido e falta de rede têm mensagem própria", () => {
    expect(resultadoDoEnvio(new ErroApi(429, "limite_autenticacao", "Muitas tentativas."), "entrar")).toEqual({
      erro: "Muitas tentativas. Aguarde alguns minutos.",
    });
    expect(resultadoDoEnvio(new ErroApi(409, "conflito", "Os dados conflitam."), "cadastrar")).toEqual({
      erro: "Esse nome de usuário ou e-mail já está em uso.",
    });
    expect(resultadoDoEnvio(new ErroRede(), "entrar")).toEqual({ erro: "Sem conexão com o servidor. Tente de novo." });
  });

  it("erro de validação da API mostra o motivo dela; o resto, uma mensagem neutra (nada interno)", () => {
    expect(resultadoDoEnvio(new ErroApi(400, "dados_invalidos", "Confira os campos informados."), "cadastrar")).toEqual({
      erro: "Confira os campos informados.",
    });
    expect(resultadoDoEnvio(new Error("TypeError: x is undefined"), "entrar")).toEqual({
      erro: "Não foi possível concluir agora. Tente de novo.",
    });
  });
});
