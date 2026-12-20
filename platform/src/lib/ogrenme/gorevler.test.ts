import { describe, expect, it } from "vitest";
import type { Istat, Sayaclar } from "@/lib/uygulama/istat";
import {
  GOREVLER,
  gorevDurumlari,
  gorevKaydiCoz,
  gorevOdulunuAl,
  gunlukGorevler,
  gunVerisi,
  HEPSI_ODULU,
  GOREV_ODULU,
} from "./gorevler";

const G = 20442;

describe("günlük görevler", () => {
  it("her gün deterministik 3 görev: bir kolay, bir orta, türleri farklı", () => {
    const turler = new Set<string>();
    for (let gun = G; gun < G + 200; gun++) {
      const g = gunlukGorevler(gun);
      expect(g).toEqual(gunlukGorevler(gun));
      expect(g).toHaveLength(3);
      expect(g[0]!.zorluk).toBe("kolay");
      expect(g[1]!.zorluk).toBe("orta");
      expect(new Set(g.map((x) => x.tur)).size).toBe(3);
      g.forEach((x) => turler.add(x.id));
    }
    // 200 günde havuzun hepsi çıkar.
    expect(turler.size).toBe(GOREVLER.length);
  });

  it("konuşma tanıma yoksa konuşma görevi yerinde başka bir görevle değişir", () => {
    const gun = Array.from({ length: 100 }, (_, i) => G + i).find((d) => gunlukGorevler(d).some((x) => x.konusma))!;
    const normal = gunlukGorevler(gun);
    const yok = gunlukGorevler(gun, { konusmaYok: true });
    expect(yok.some((x) => x.konusma)).toBe(false);
    expect(new Set(yok.map((x) => x.tur)).size).toBe(3);
    normal.forEach((x, i) => !x.konusma && expect(yok[i]).toBe(x));
  });

  it("ölçüler: bugün sulanan yaprak, istatistikteki XP, beceri başına doğru ve biten tur", () => {
    const v = gunVerisi(
      {
        done: { a: G, b: G, c: G - 1 },
        istat: {
          [G]: { x: 35, b: { "0l": [3, 1, 0, 1, 1, 60], "1l": [1, 0, 0, 0, 0, 5], "0s": [2, 0, 0, 0, 0, 9] } },
          [G - 1]: { x: 99, b: { "0w": [9, 0, 0, 0, 0, 0] } },
        },
      },
      G,
    );
    expect(v).toEqual({ yaprak: 2, xp: 35, dogru: { listening: 4, reading: 0, writing: 0, speaking: 2 }, biten: 1 });
  });

  it("biten görev bir kez toplanır; üçü de toplanınca ek ödül", () => {
    // Her ölçü bol: üç görev de biter.
    const s9 = (biten = 0): Sayaclar => [9, 0, 0, 0, biten, 0];
    const istat = {
      [G]: {
        x: 100,
        b: { "0l": s9(2), "0r": s9(), "0w": s9(), "0s": s9() },
      },
    };
    const done = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`k${i}`, G]));
    const g = { done, istat: istat as Istat };
    expect(gorevDurumlari(g, undefined, G).gorevler.every((d) => d.tamam && !d.alindi)).toBe(true);
    let r = gorevOdulunuAl(g, undefined, G, 1);
    expect(r).toEqual({ kayit: { d: G, a: 2 }, xp: GOREV_ODULU, hepsi: false });
    expect(gorevOdulunuAl(g, r.kayit, G, 1).xp).toBe(0);
    r = gorevOdulunuAl(g, r.kayit, G, 0);
    r = gorevOdulunuAl(g, r.kayit, G, 2);
    expect(r).toEqual({ kayit: { d: G, a: 15 }, xp: GOREV_ODULU + HEPSI_ODULU, hepsi: true });
    expect(gorevDurumlari(g, r.kayit, G).hepsiAlindi).toBe(true);
    // Ertesi gün işaretler sıfırdan.
    expect(gorevDurumlari(g, r.kayit, G + 1).gorevler.some((d) => d.alindi)).toBe(false);
  });

  it("bitmemiş görevin ödülü alınmaz", () => {
    expect(gorevOdulunuAl({ done: {} }, undefined, G, 0)).toEqual({ kayit: undefined, xp: 0, hepsi: false });
  });

  it("bozuk işaret düşer", () => {
    expect(gorevKaydiCoz({ d: G, a: 7 })).toEqual({ d: G, a: 7 });
    expect(gorevKaydiCoz({ d: G, a: 16 })).toBeUndefined();
    expect(gorevKaydiCoz({ d: "x", a: 1 })).toBeUndefined();
  });
});
