import { defaultPreferences, parsePreferences } from "@/domain/preferences";

describe("preferências guardadas no aparelho", () => {
  it("sem nada guardado, valem os padrões (tema do sistema, todos os avisos ligados)", () => {
    expect(parsePreferences(null)).toEqual(defaultPreferences);
    expect(defaultPreferences).toEqual({ theme: "system", notify: { likes: true, comments: true, follows: true } });
  });

  it("lê o que foi guardado", () => {
    const raw = JSON.stringify({ theme: "dark", notify: { likes: false, comments: true, follows: false } });
    expect(parsePreferences(raw)).toEqual({ theme: "dark", notify: { likes: false, comments: true, follows: false } });
  });

  it("campo inválido volta ao padrão sem perder os outros", () => {
    const raw = JSON.stringify({ theme: "roxo", notify: { likes: "sim", follows: false } });
    expect(parsePreferences(raw)).toEqual({ theme: "system", notify: { likes: true, comments: true, follows: false } });
  });

  it("texto corrompido ou de outro formato vira o padrão", () => {
    expect(parsePreferences("{quebrado")).toEqual(defaultPreferences);
    expect(parsePreferences("[1,2]")).toEqual(defaultPreferences);
    expect(parsePreferences('"dark"')).toEqual(defaultPreferences);
  });
});
