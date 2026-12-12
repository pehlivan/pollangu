import { describe, expect, it } from "vitest";
import { okumaSuresiMs } from "./okuma";

describe("okuma süresi", () => {
  it("boş metin için sıfır", () => {
    expect(okumaSuresiMs("   ")).toBe(0);
  });

  it("uzun metin ve yavaş hız daha uzun sürer, üst sınır 8 sn", () => {
    const kisa = okumaSuresiMs("I know");
    const uzun = okumaSuresiMs("I would like to drink a glass of water");
    expect(uzun).toBeGreaterThan(kisa);
    expect(okumaSuresiMs("I know", 0.5)).toBeGreaterThan(kisa);
    expect(okumaSuresiMs("a".repeat(1000))).toBe(8000);
    expect(okumaSuresiMs("I know", 0)).toBe(kisa);
  });
});
