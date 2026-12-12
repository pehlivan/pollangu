import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DERS_BITKILERI, dersAsamasi, dersSimgesi } from "./dersSimgesi";

describe("ders kartı simgesi", () => {
  it("aşama yaprak sayısına göre: 0 → 1, 1-3 → 2, 4-7 → 3, 8 → 4", () => {
    expect([0, 1, 3, 4, 7, 8].map(dersAsamasi)).toEqual([1, 2, 2, 3, 3, 4]);
  });
  it("bitki seviyeye göre", () => {
    expect(dersSimgesi(0, 0)).toBe("/img/ders/tohum-1.svg");
    expect(dersSimgesi(1, 2)).toBe("/img/ders/filiz-2.svg");
    expect(dersSimgesi(2, 5)).toBe("/img/ders/cicek-3.svg");
    expect(dersSimgesi(4, 8)).toBe("/img/ders/orman-4.svg");
  });
  it("20 simgenin hepsi public/img/ders altında", () => {
    for (const b of DERS_BITKILERI)
      for (const a of [1, 2, 3, 4])
        expect(existsSync(resolve(__dirname, `../../../public/img/ders/${b}-${a}.svg`))).toBe(true);
  });
});
