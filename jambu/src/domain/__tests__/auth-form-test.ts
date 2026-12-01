import { isEmail, loginForm, passwordMinLength, recoverForm, signupForm, usernameError } from "@/domain/auth-form";

describe("isEmail", () => {
  it.each(["lucas@jambu.app", "a.b+c@x.com.br", "  lucas@jambu.app  "])("aceita %j", (value) => {
    expect(isEmail(value)).toBe(true);
  });

  it.each(["", "lucas", "lucas@", "@jambu.app", "lucas@jambu", "lu cas@jambu.app"])("recusa %j", (value) => {
    expect(isEmail(value)).toBe(false);
  });
});

describe("usernameError", () => {
  it("vazio não mostra erro (o usuário ainda não digitou)", () => {
    expect(usernameError("")).toBeNull();
  });

  it.each(["lucas", "@lucas", "lucas_gomes", "Lu7"])("aceita %j (o @ do começo é só visual)", (value) => {
    expect(usernameError(value)).toBeNull();
  });

  it("menos de 3 caracteres explica o mínimo", () => {
    expect(usernameError("@lu")).toBe("Use de 3 a 30 caracteres.");
  });

  it("caracteres fora de letras, números e _ explicam o que vale", () => {
    expect(usernameError("lucas.gomes")).toBe("Use só letras, números e _.");
  });
});

describe("loginForm", () => {
  it("só envia com identificador e senha preenchidos", () => {
    expect(loginForm({ email: "", password: "" }).canSubmit).toBe(false);
    expect(loginForm({ email: "lucas@jambu.app", password: "" }).canSubmit).toBe(false);
    expect(loginForm({ email: "lucas@jambu.app", password: "x" }).canSubmit).toBe(true);
  });

  it("aceita nome de usuário no lugar do e-mail (a API recebe um identificador)", () => {
    expect(loginForm({ email: "lucas", password: "segredo" }).canSubmit).toBe(true);
  });
});

describe("signupForm", () => {
  const valid = { name: "Lucas Gomes", username: "@lucas", email: "lucas@jambu.app", password: "a".repeat(passwordMinLength) };

  it("tudo válido envia", () => {
    expect(signupForm(valid)).toEqual({ canSubmit: true, reason: null });
  });

  it("senha curta não envia e diz o mínimo", () => {
    const result = signupForm({ ...valid, password: "a".repeat(passwordMinLength - 1) });
    expect(result).toEqual({ canSubmit: false, reason: `A senha precisa de pelo menos ${passwordMinLength} caracteres.` });
  });

  it("o motivo segue a ordem dos campos", () => {
    expect(signupForm({ ...valid, name: " ", email: "x" }).reason).toBe("Preencha seu nome.");
    expect(signupForm({ ...valid, username: "lu" }).reason).toBe("Use de 3 a 30 caracteres.");
    expect(signupForm({ ...valid, email: "lucas@" }).reason).toBe("Confira o e-mail.");
  });

  it("nome de usuário vazio também bloqueia", () => {
    expect(signupForm({ ...valid, username: "" }).reason).toBe("Escolha um nome de usuário.");
  });
});

describe("recoverForm", () => {
  it("só envia com e-mail válido", () => {
    expect(recoverForm("lucas@").canSubmit).toBe(false);
    expect(recoverForm("lucas@jambu.app").canSubmit).toBe(true);
  });
});
