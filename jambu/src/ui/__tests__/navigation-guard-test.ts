import { createNavigationGuard } from "@/ui/navigation-guard";

describe("createNavigationGuard", () => {
  it("o primeiro toque navega", () => {
    const guard = createNavigationGuard(600, () => 1000);
    expect(guard()).toBe(true);
  });

  it("um segundo toque logo depois é ignorado (não abre duas telas)", () => {
    let now = 1000;
    const guard = createNavigationGuard(600, () => now);
    guard();
    now = 1250;
    expect(guard()).toBe(false);
  });

  it("passada a janela, volta a navegar", () => {
    let now = 1000;
    const guard = createNavigationGuard(600, () => now);
    guard();
    now = 1600;
    expect(guard()).toBe(true);
  });

  it("toques ignorados não esticam a janela", () => {
    let now = 1000;
    const guard = createNavigationGuard(600, () => now);
    guard();
    now = 1400;
    guard(); // ignorado
    now = 1650;
    expect(guard()).toBe(true);
  });
});
