import { photoBounds } from "@/features/media/photo-geometry";

describe("photoBounds", () => {
  it("mantém o zoom dentro da foto contida (paisagem)", () => {
    expect(photoBounds(400, 800, 1200, 900, 1)).toEqual({ x: 0, y: 0 });
    expect(photoBounds(400, 800, 1200, 900, 2)).toEqual({ x: 200, y: 0 });
    expect(photoBounds(800, 400, 1200, 900, 1)).toEqual({ x: 0, y: 0 });
  });

  it("mantém o zoom dentro da foto contida (retrato)", () => {
    const bounds = photoBounds(400, 800, 900, 1200, 3);
    expect(bounds.x).toBe(400);
    expect(bounds.y).toBeCloseTo(400);
  });
});
