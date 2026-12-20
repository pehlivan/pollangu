import { describe, expect, it } from "vitest";
import { calisilanGunler, sozCoz, sozDurumu, sozVerilebilir, tutulanSoz } from "./bahceSozu";

const B = 20440;

describe("Bahçe sözü", () => {
  it("yalnız 7, 14, 30 günlük söz geçerli", () => {
    expect(sozCoz({ n: 14, b: B })).toEqual({ n: 14, b: B });
    expect(sozCoz({ n: 10, b: B })).toBeUndefined();
    expect(sozCoz({ n: 7, b: "20440" })).toBeUndefined();
    expect(sozCoz({ n: 7, b: 3 })).toBeUndefined();
    expect(sozCoz(null)).toBeUndefined();
  });

  it("çalışılan günler: rozet kaydının yaprak sayıları, yaprakların sulama günleri ve doğru cevaplı istatistik günleri", () => {
    const g = calisilanGunler({
      done: { a: B + 2, b: 1, c: true },
      rozet: { y: { [B]: 4, [B + 1]: 0 } },
      istat: {
        [B + 3]: { b: { "0l": [2, 0, 0, 0, 0, 30] } },
        [B + 4]: { x: 5, b: { "0w": [0, 3, 0, 0, 0, 30] } },
      },
    });
    expect([...g].sort()).toEqual([B, B + 2, B + 3]);
  });

  it("kaçırılan gün sözü bozmaz, sayılmaz; süre dolunca biter", () => {
    const soz = { n: 7 as const, b: B };
    const gunler = new Set([B, B + 1, B + 3]);
    const d = sozDurumu(soz, gunler, B + 3);
    expect(d).toMatchObject({ gun: 4, tutulan: 3, bitti: false, tamam: false });
    expect(d.gunler).toEqual([true, true, false, true, null, null, null]);
    // Bugün henüz çalışılmadıysa bugün "bekliyor" sayılır.
    expect(sozDurumu(soz, gunler, B + 4).gunler[4]).toBeNull();
    const son = sozDurumu(soz, gunler, B + 7);
    expect(son).toMatchObject({ gun: 7, tutulan: 3, bitti: true, tamam: false });
    expect(son.gunler.filter((x) => x === false)).toHaveLength(4);
  });

  it("bütün günler tutulunca tamam; rozet ölçüsü sözün uzunluğu", () => {
    const y = Object.fromEntries(Array.from({ length: 14 }, (_, i) => [String(B + i), 2]));
    expect(tutulanSoz({ n: 14, b: B }, { done: {}, rozet: { y } }, B + 13)).toEqual({ "14": 1 });
    expect(tutulanSoz({ n: 30, b: B }, { done: {}, rozet: { y } }, B + 13)).toEqual({});
    expect(tutulanSoz(undefined, { done: {}, rozet: { y } }, B + 13)).toEqual({});
  });

  it("süren söz bitmeden yenisi verilemez", () => {
    expect(sozVerilebilir(undefined, B)).toBe(true);
    expect(sozVerilebilir({ n: 7, b: B }, B + 6)).toBe(false);
    expect(sozVerilebilir({ n: 7, b: B }, B + 7)).toBe(true);
  });
});
