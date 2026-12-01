import { staggerDelay } from "@/design/motion";

describe("staggerDelay", () => {
  it.each([
    [0, 0],
    [1, 35],
    [7, 245],
  ])("o item %s entra %s ms depois do primeiro", (index, delay) => {
    expect(staggerDelay(index)).toBe(delay);
  });

  it.each([8, 9, 30])("a partir do 8º item não escalona mais (item %s)", (index) => {
    expect(staggerDelay(index)).toBe(245);
  });
});
