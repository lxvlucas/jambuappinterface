import { resolverApiUrl } from "@/data/api/config";
import { acordarApi, ErroRede, requisicao } from "@/data/api/http";

describe("resolverApiUrl · EXPO_PUBLIC_API_URL", () => {
  it("aceita https e tira a barra final", () => {
    expect(resolverApiUrl("https://api.jambu.app/", false)).toBe("https://api.jambu.app");
  });

  it("sem URL, explica o que configurar", () => {
    expect(() => resolverApiUrl(undefined, true)).toThrow("EXPO_PUBLIC_API_URL");
    expect(() => resolverApiUrl("  ", true)).toThrow("EXPO_PUBLIC_API_URL");
  });

  it("http só para a máquina local ou o emulador, e só em desenvolvimento", () => {
    expect(resolverApiUrl("http://10.0.2.2:8080", true)).toBe("http://10.0.2.2:8080");
    expect(resolverApiUrl("http://localhost:8080", true)).toBe("http://localhost:8080");
    expect(() => resolverApiUrl("http://10.0.2.2:8080", false)).toThrow("https");
    expect(() => resolverApiUrl("http://api.jambu.app", true)).toThrow("https");
    expect(() => resolverApiUrl("ftp://api.jambu.app", true)).toThrow("https");
  });
});

describe("requisicao · tempo limite", () => {
  it("desiste depois do tempo limite com erro de rede (o servidor pode estar acordando)", async () => {
    const fetchParado = ((_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      })) as unknown as typeof fetch;
    await expect(requisicao(fetchParado, "https://api.jambu.test/api/x", { timeoutMs: 10 })).rejects.toBeInstanceOf(ErroRede);
  });
});

describe("acordarApi · Render dormindo", () => {
  it("chama o health sem esperar a resposta nem quebrar se falhar", async () => {
    const urls: string[] = [];
    const fetchQueFalha = ((url: string) => {
      urls.push(url);
      return Promise.reject(new TypeError("Network request failed"));
    }) as unknown as typeof fetch;
    expect(() => acordarApi(fetchQueFalha, "https://api.jambu.test")).not.toThrow();
    await Promise.resolve();
    expect(urls).toEqual(["https://api.jambu.test/actuator/health"]);
  });
});
