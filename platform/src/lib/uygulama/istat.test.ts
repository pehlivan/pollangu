import { describe, expect, it } from "vitest";
import { istatBirlestir, istatCoz, istatEkle, ISTAT_GUN_SINIRI } from "./istat";

describe("beceri istatistiği", () => {
  it("sayaçları seviye ve beceriye göre artırır, XP'yi günlük toplar", () => {
    let s = istatEkle(undefined, 20433, 0, "writing", { dogru: 1, saniye: 12.4, baslanan: 1 }, 15);
    s = istatEkle(s, 20433, 0, "writing", { yanlis: 1, saniye: 5 });
    s = istatEkle(s, 20433, 2, "speaking", { dogru: 1 }, 20);
    expect(s["20433"]).toEqual({ x: 35, b: { "0w": [1, 1, 0, 1, 0, 17], "2s": [1, 0, 0, 0, 0, 0] } });
  });

  it("eksi ve bozuk değerleri saymaz", () => {
    const s = istatEkle(undefined, 20433, 1, "reading", { dogru: -3 });
    expect(s["20433"]!.b!["1r"]).toEqual([0, 0, 0, 0, 0, 0]);
    expect(istatCoz({ "20433": { x: -1, b: { "9z": [1], "0l": [1, "a", -2] } }, bozuk: 1 })).toEqual({
      "20433": { b: { "0l": [1, 0, 0, 0, 0, 0] } },
    });
    expect(istatCoz(null)).toEqual({});
  });

  it("iki cihazı hücre hücre en büyük değerle birleştirir (iki kez saymaz)", () => {
    const a = {
      "20433": { x: 10, b: { "0l": [2, 1, 0, 1, 0, 30] as [number, number, number, number, number, number] } },
    };
    const b = {
      "20433": { x: 5, b: { "0l": [1, 3, 0, 0, 0, 40] as [number, number, number, number, number, number] } },
      "20434": { x: 5 },
    };
    expect(istatBirlestir(a, b)).toEqual({
      "20433": { x: 10, b: { "0l": [2, 3, 0, 1, 0, 40] } },
      "20434": { x: 5 },
    });
  });

  it("en fazla 120 gün tutar, en yenileri kalır", () => {
    let s = {};
    for (let g = 20000; g < 20000 + ISTAT_GUN_SINIRI + 5; g++) s = istatEkle(s, g, 0, "listening", { dogru: 1 });
    const gunler = Object.keys(s).map(Number);
    expect(gunler).toHaveLength(ISTAT_GUN_SINIRI);
    expect(Math.min(...gunler)).toBe(20005);
  });

  it("yanlış cevapta günlük XP düşer ama sıfırın altına inmez", () => {
    let s = istatEkle(undefined, 20433, 0, "reading", { dogru: 1 }, 10);
    s = istatEkle(s, 20433, 0, "reading", { yanlis: 1 }, -5);
    expect(s["20433"]!.x).toBe(5);
    s = istatEkle(s, 20433, 0, "reading", { yanlis: 1 }, -5);
    s = istatEkle(s, 20433, 0, "reading", { yanlis: 1 }, -5);
    expect(s["20433"]!.x).toBeUndefined();
    expect(s["20433"]!.b!["0r"]).toEqual([1, 3, 0, 0, 0, 0]);
  });
});
