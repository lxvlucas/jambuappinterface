import { createToastStore } from "@/ui/toast-store";

// Aviso curto ("Meal publicada!"): aparece por cima de qualquer tela e some sozinho.
describe("createToastStore", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("mostrar deixa o aviso visível para quem assina", () => {
    const store = createToastStore(2500);
    const listener = jest.fn();
    store.subscribe(listener);
    store.show({ message: "Meal publicada!", tone: "success" });
    expect(store.getSnapshot()).toMatchObject({ message: "Meal publicada!", tone: "success" });
    expect(listener).toHaveBeenCalled();
  });

  it("some sozinho depois da duração", () => {
    const store = createToastStore(2500);
    store.show({ message: "Meal publicada!", tone: "success" });
    jest.advanceTimersByTime(2499);
    expect(store.getSnapshot()).not.toBeNull();
    jest.advanceTimersByTime(1);
    expect(store.getSnapshot()).toBeNull();
  });

  it("um aviso novo troca o atual e recomeça o tempo", () => {
    const store = createToastStore(2500);
    store.show({ message: "Primeiro", tone: "success" });
    jest.advanceTimersByTime(2000);
    store.show({ message: "Segundo", tone: "success" });
    jest.advanceTimersByTime(2000);
    expect(store.getSnapshot()?.message).toBe("Segundo");
    jest.advanceTimersByTime(500);
    expect(store.getSnapshot()).toBeNull();
  });

  it("cada aviso tem id próprio (a animação de entrada reinicia ao trocar)", () => {
    const store = createToastStore(2500);
    store.show({ message: "A", tone: "success" });
    const first = store.getSnapshot()?.id;
    store.show({ message: "A", tone: "success" });
    expect(store.getSnapshot()?.id).not.toBe(first);
  });

  it("dispensar esconde na hora", () => {
    const store = createToastStore(2500);
    store.show({ message: "Meal publicada!", tone: "success" });
    store.dismiss();
    expect(store.getSnapshot()).toBeNull();
  });

  it("parar de assinar não recebe mais avisos", () => {
    const store = createToastStore(2500);
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();
    store.show({ message: "Meal publicada!", tone: "success" });
    expect(listener).not.toHaveBeenCalled();
  });
});
