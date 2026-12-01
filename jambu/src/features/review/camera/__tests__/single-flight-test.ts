import { singleFlight } from "@/features/review/camera/single-flight";

// Disparo da câmera: takePictureAsync leva centenas de ms. Tocar de novo nesse meio-tempo não
// pode tirar uma segunda foto (viraria um prato a mais).
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

describe("singleFlight", () => {
  it("enquanto a primeira chamada não termina, as outras são ignoradas (null)", async () => {
    const shot = deferred<string>();
    const take = jest.fn(() => shot.promise);
    const shoot = singleFlight(take);

    const first = shoot();
    const second = shoot();
    shot.resolve("file:///foto.jpg");

    await expect(first).resolves.toBe("file:///foto.jpg");
    await expect(second).resolves.toBeNull();
    expect(take).toHaveBeenCalledTimes(1);
  });

  it("depois que termina, libera a próxima", async () => {
    const take = jest.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b");
    const shoot = singleFlight(take);
    await expect(shoot()).resolves.toBe("a");
    await expect(shoot()).resolves.toBe("b");
  });

  it("se falhar, repassa o erro e libera de novo (dá para tentar outra vez)", async () => {
    const take = jest.fn().mockRejectedValueOnce(new Error("câmera ocupada")).mockResolvedValueOnce("ok");
    const shoot = singleFlight(take);
    await expect(shoot()).rejects.toThrow("câmera ocupada");
    await expect(shoot()).resolves.toBe("ok");
  });

  it("repassa o argumento da chamada (a câmera entra no toque, não na criação)", async () => {
    const take = jest.fn(async (camera: string) => `foto de ${camera}`);
    const shoot = singleFlight(take);
    await expect(shoot("traseira")).resolves.toBe("foto de traseira");
    expect(take).toHaveBeenCalledWith("traseira");
  });
});
