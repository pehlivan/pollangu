import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { haftaBasi } from "@/lib/lig/lig";
import type { Istat, Sayaclar } from "./istat";
import { kisiselIstat, ZAYIF_ESIK } from "./kisiselIstat";

const kalip = (ad: string) => ({
  grup: "G",
  kalip: ad,
  ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}` })),
});
const paket = {
  dil: "tr-en",
  seviyeler: [{ ad: "Tohum", cef: "A1", kaliplar: [kalip("I am"), kalip("I can")] }],
} as unknown as PaketIskeleti;

// 2026-12-17 perşembe
const BUGUN = Math.round(Date.UTC(2026, 11, 17) / 864e5);
const s = (dogru: number, yanlis = 0, atlanan = 0, saniye = 0): Sayaclar => [dogru, yanlis, atlanan, 0, 0, saniye];

describe("kisiselIstat", () => {
  it("boş kayıtta sıfırlar döner", () => {
    const r = kisiselIstat(paket, { xp: 0, done: {} }, undefined, BUGUN);
    expect(r.yediGun).toHaveLength(7);
    expect(r.yediGun.at(-1)).toEqual({ gun: BUGUN, xp: 0 });
    expect(r.hafta).toEqual({ xp: 0, dogru: 0, dakika: 0, gun: 0, yaprak: 0 });
    expect(r.enZayif).toBeNull();
    expect(r.beceriler.every((b) => b.oran === null)).toBe(true);
    expect(r.kalip).toBe(0);
  });

  it("bu haftayı pazartesiden sayar, geçen haftayı saymaz", () => {
    const bas = haftaBasi(BUGUN);
    const istat: Istat = {
      [bas - 1]: { x: 500, b: { "0r": s(40) } },
      [bas]: { x: 30, b: { "0r": s(3, 1, 0, 120), "0w": s(2) } },
      [BUGUN]: { x: 20, b: { "0s": s(1, 0, 0, 60) } },
    };
    const done = { a: bas, b: BUGUN, c: bas - 1, d: 1 as const };
    const r = kisiselIstat(paket, { xp: 0, done }, istat, BUGUN);
    expect(r.hafta).toEqual({ xp: 50, dogru: 6, dakika: 3, gun: 2, yaprak: 2 });
    expect(r.yediGun.map((g) => g.xp)).toEqual([0, 0, 500, 30, 0, 0, 20]);
    expect(r.enIyiGun).toBe(500);
    expect(r.cumle).toBe(4);
  });

  it("en zayıf beceri yeterli denemesi olanlar arasından seçilir", () => {
    const istat: Istat = {
      [BUGUN]: {
        b: {
          "0l": s(ZAYIF_ESIK, 0),
          "0r": s(5, 5, 2),
          "1r": s(0, 0, 0),
          "0s": s(0, 3), // az deneme: aday değil
        },
      },
    };
    const r = kisiselIstat(paket, { xp: 0, done: {} }, istat, BUGUN);
    expect(r.enZayif).toBe("reading");
    const okuma = r.beceriler.find((b) => b.beceri === "reading")!;
    expect(okuma).toMatchObject({ dogru: 5, yanlis: 7 });
    expect(okuma.oran).toBeCloseTo(5 / 12);
  });

  it("30 günden eski beceri verisi sayılmaz", () => {
    const istat: Istat = { [BUGUN - 30]: { b: { "0w": s(0, 20) } } };
    const r = kisiselIstat(paket, { xp: 0, done: {} }, istat, BUGUN);
    expect(r.beceriler.find((b) => b.beceri === "writing")!.oran).toBeNull();
  });

  it("açtırılan çiçekleri (kalıp) sayar", () => {
    const puan = { [cicekAnahtari(0, paket.seviyeler[0]!.kaliplar[0]!)]: "22222222.22222222.22222222.22222222" };
    const r = kisiselIstat(paket, { xp: 0, done: {}, puan }, undefined, BUGUN);
    expect(r.kalip).toBe(1);
  });
});
