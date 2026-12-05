import { obterLocalizacaoPrecisa, permissaoPrecisa, type Gps } from "@/data/localizacao";

const AQUI = { latitude: -2.53051, longitude: -44.30219 };
const concedida = { status: "granted" as const, canAskAgain: true, android: { accuracy: "fine" as const } };

function gps(extra: Partial<Gps> = {}): Gps & { pedidos: number; precisas: number } {
  const falso = {
    pedidos: 0,
    precisas: 0,
    permissao: async () => concedida,
    pedirPermissao: async () => {
      falso.pedidos++;
      return concedida;
    },
    ultimaPosicao: async () => ({ latitude: -2.54, longitude: -44.27 }),
    posicaoAtual: async () => ({ latitude: -2.54, longitude: -44.27 }),
    posicaoPrecisa: async () => {
      falso.precisas++;
      return AQUI;
    },
    ...extra,
  };
  return falso;
}

describe("localização precisa (Estou no restaurante agora)", () => {
  test("com permissão devolve a posição precisa, sem arredondar", async () => {
    const falso = gps();
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toEqual(AQUI);
    expect(falso.precisas).toBe(1);
    expect(falso.pedidos).toBe(0);
  });

  test("ainda sem resposta: pede a permissão e segue", async () => {
    const falso = gps({ permissao: async () => ({ status: "undetermined", canAskAgain: true }) });
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toEqual(AQUI);
    expect(falso.pedidos).toBe(1);
  });

  test("negada", async () => {
    const falso = gps({ permissao: async () => ({ status: "denied", canAskAgain: false }) });
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toBe("negada");
    expect(falso.precisas).toBe(0);
  });

  test("só a aproximada (herdada do Explorar): pede a precisa e segue se a pessoa aceitar", async () => {
    const falso = gps({
      permissao: async () => ({ status: "granted", canAskAgain: true, android: { accuracy: "coarse" } }),
    });
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toEqual(AQUI);
    expect(falso.pedidos).toBe(1);
  });

  test("só a aproximada (Android 12+) depois de pedir conta como negada: erraria em ~1 km", async () => {
    const falso = gps({
      permissao: async () => ({ status: "granted", canAskAgain: true, android: { accuracy: "coarse" } }),
      pedirPermissao: async () => ({ status: "granted", canAskAgain: true, android: { accuracy: "coarse" } }),
    });
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toBe("negada");
  });

  test("GPS falhou", async () => {
    const falso = gps({
      posicaoPrecisa: async () => {
        throw new Error("Location services are disabled");
      },
    });
    await expect(obterLocalizacaoPrecisa(falso)).resolves.toBe("indisponivel");
  });

  test("GPS que demora mais que o limite conta como indisponível (não gira para sempre)", async () => {
    const falso = gps({ posicaoPrecisa: () => new Promise(() => {}) });
    await expect(obterLocalizacaoPrecisa(falso, 20)).resolves.toBe("indisponivel");
  });
});

describe("permissão precisa sem perguntar (Você está aqui?)", () => {
  test("precisa já concedida", async () => {
    const falso = gps();
    await expect(permissaoPrecisa(falso)).resolves.toBe("concedida");
    expect(falso.pedidos).toBe(0);
  });

  test("só a aproximada (herdada do Explorar) pede em vez de usar: erraria o lugar em ~1 km", async () => {
    const falso = gps({ permissao: async () => ({ status: "granted", canAskAgain: true, android: { accuracy: "coarse" } }) });
    await expect(permissaoPrecisa(falso)).resolves.toBe("pedir");
    expect(falso.pedidos).toBe(0);
  });

  test("ainda sem resposta: pedir (só no toque)", async () => {
    const falso = gps({ permissao: async () => ({ status: "undetermined", canAskAgain: true }) });
    await expect(permissaoPrecisa(falso)).resolves.toBe("pedir");
    expect(falso.pedidos).toBe(0);
  });

  test("negada sem poder perguntar de novo fica negada", async () => {
    const falso = gps({ permissao: async () => ({ status: "denied", canAskAgain: false }) });
    await expect(permissaoPrecisa(falso)).resolves.toBe("negada");
  });

  test("falha ao ler a permissão conta como negada (a linha some)", async () => {
    const falso = gps({ permissao: async () => { throw new Error("x"); } });
    await expect(permissaoPrecisa(falso)).resolves.toBe("negada");
  });
});
