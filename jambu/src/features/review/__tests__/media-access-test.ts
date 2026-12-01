import { accessState } from "@/features/review/media-access";

// Formato do PermissionResponse do Expo (expo-media-library e expo-camera).
const response = (overrides: {
  status: "granted" | "denied" | "undetermined";
  canAskAgain?: boolean;
  accessPrivileges?: "all" | "limited" | "none";
}) => ({
  granted: overrides.status === "granted",
  canAskAgain: overrides.canAskAgain ?? true,
  expires: "never" as const,
  ...overrides,
});

describe("accessState", () => {
  it("ainda lendo a permissão: checking (a tela não pisca o pedido)", () => {
    expect(accessState(null)).toBe("checking");
  });

  it("nunca perguntado: undetermined (a tela pede na hora)", () => {
    expect(accessState(response({ status: "undetermined" }))).toBe("undetermined");
  });

  it("acesso total à galeria: granted", () => {
    expect(accessState(response({ status: "granted", accessPrivileges: "all" }))).toBe("granted");
  });

  it("câmera concedida (sem accessPrivileges): granted", () => {
    expect(accessState(response({ status: "granted" }))).toBe("granted");
  });

  it("só algumas fotos (iOS 14+ / Android 14+): limited — mostra as liberadas e 'Gerenciar'", () => {
    expect(accessState(response({ status: "granted", accessPrivileges: "limited" }))).toBe("limited");
  });

  it("negado, mas dá para perguntar de novo: denied", () => {
    expect(accessState(response({ status: "denied", canAskAgain: true }))).toBe("denied");
  });

  it("negado de vez: blocked — só pelos Ajustes (ou o seletor do sistema)", () => {
    expect(accessState(response({ status: "denied", canAskAgain: false }))).toBe("blocked");
  });

  it("a biblioteca recusou ler a permissão (Expo Go no Android): unavailable — só o seletor do sistema", () => {
    expect(accessState("unavailable")).toBe("unavailable");
  });
});
