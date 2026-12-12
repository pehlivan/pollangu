import { describe, expect, it } from "vitest";
import { BECERILER } from "./kayit";
import {
  BECERI_ADI,
  BECERI_SIRASI,
  BECERI_XP,
  ILK_BECERI,
  SERI_BONUSU,
  YANLIS_CEZASI,
  dogruXp,
  seriIlerlet,
  xpUygula,
} from "./beceri";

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

describe("puan kuralları", () => {
  it("yanlış cevap becerinin yarısını götürür (yukarı yuvarlanır)", () => {
    expect(BECERI_SIRASI.map((b) => YANLIS_CEZASI[b])).toEqual([3, 5, 8, 10]);
  });

  it("ilk denemede tam, sonra yarım XP", () => {
    expect(dogruXp("reading", 0)).toBe(10);
    expect(dogruXp("reading", 1)).toBe(5);
    expect(dogruXp("speaking", 3)).toBe(10);
    expect(dogruXp("listening", 1)).toBe(3);
  });

  it("3 ilk denemede doğru arka arkaya bonus verir, yanlış sıfırlar", () => {
    let s = 0;
    const bonuslar: number[] = [];
    for (const d of [true, true, true, true, false, true, true, true]) {
      const r = seriIlerlet(s, d);
      s = r.seri;
      bonuslar.push(r.bonus);
    }
    expect(bonuslar).toEqual([0, 0, SERI_BONUSU, 0, 0, 0, 0, SERI_BONUSU]);
    expect(seriIlerlet(5, true)).toEqual({ seri: 6, bonus: SERI_BONUSU });
  });

  it("XP sıfırın altına inmez", () => {
    expect(xpUygula(4, -10)).toBe(0);
    expect(xpUygula(40, -10)).toBe(30);
    expect(xpUygula(0, 5)).toBe(5);
  });
});
