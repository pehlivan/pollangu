import { describe, expect, it } from "vitest";
import { BECERILER } from "./kayit";
import { BECERI_ADI, BECERI_SIRASI, BECERI_XP, ILK_BECERI } from "./beceri";

describe("beceriler", () => {
  it("sıra: Dinleme, Okuma, Yazma, Konuşma", () => {
    expect(BECERI_SIRASI.map((b) => BECERI_ADI[b])).toEqual(["Dinleme", "Okuma", "Yazma", "Konuşma"]);
    expect([...BECERI_SIRASI].sort()).toEqual([...BECERILER].sort());
    expect(ILK_BECERI).toBe("listening");
  });

  it("XP 5, 10, 15, 20: en çok konuşma kazandırır, hepsi tam sayı", () => {
    expect(BECERI_SIRASI.map((b) => BECERI_XP[b])).toEqual([5, 10, 15, 20]);
    for (const xp of Object.values(BECERI_XP)) expect(Number.isInteger(xp)).toBe(true);
  });
});
