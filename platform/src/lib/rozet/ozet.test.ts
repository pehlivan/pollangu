import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { gunNo } from "@/lib/ogrenme/gunluk";
import { donemOzeti, ozetDonemi } from "./ozet";
import type { RozetGirdisi } from "./rozetKaydi";

const paket = {
  dil: "tr-en",
  seviyeler: [
    {
      ad: "Tohum",
      cef: "A1",
      kaliplar: [{ grup: "G", kalip: "I am", ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}` })) }],
    },
  ],
} as unknown as PaketIskeleti;

const g = (d: string) => gunNo(new Date(`${d}T12:00:00`));

describe("özet kartı", () => {
  it("pazartesi geçen hafta, ayın 1'i geçen ay (pazartesiye denk gelirse ay), öbür günler yok", () => {
    expect(ozetDonemi(new Date(2026, 11, 21, 9))).toEqual({
      tur: "hafta",
      bas: g("2026-12-14"),
      son: g("2026-12-20"),
      anahtar: "h:2026-W51",
    });
    expect(ozetDonemi(new Date(2027, 1, 1, 9))).toEqual({
      tur: "ay",
      bas: g("2027-01-01"),
      son: g("2027-01-31"),
      anahtar: "a:2027-01",
    });
    expect(ozetDonemi(new Date(2026, 11, 16, 9))).toBeNull();
    // Deneme: günü beklemeden.
    expect(ozetDonemi(new Date(2026, 11, 16, 9), "hafta")?.anahtar).toBe("h:2026-W50");
    expect(ozetDonemi(new Date(2026, 11, 16, 9), "ay")).toMatchObject({ bas: g("2026-11-01"), son: g("2026-11-30") });
  });

  it("haftalık: dönemin rozetleri (pazartesi kazanılan haftalık rozet geçen haftaya), çiçek, güneş, lig, sıradaki", () => {
    const simdi = new Date(2026, 11, 21, 9);
    const donem = ozetDonemi(simdi)!;
    const k: RozetGirdisi = {
      xp: 900,
      done: {},
      lang: "en",
      istat: { [g("2026-12-13")]: { x: 500 }, [g("2026-12-15")]: { x: 120 }, [g("2026-12-20")]: { x: 30 } },
      rozet: {
        k: {
          "ilk-isik": "2026-12-15",
          "en:ilk-cicek": "2026-12-16",
          "ru:ilk-cicek": "2026-12-17", // başka dil: sayılmaz
          "tam-hafta-2026-W51": "2026-12-21", // pazartesi kazanıldı, geçen haftaya ait
          "gunesli-sabah": "2026-12-10", // dönem dışı
        },
        y: { [g("2026-12-15")]: 16, [g("2026-12-16")]: 9, [g("2026-12-12")]: 40 },
      },
    };
    const lig = [
      { bas: g("2026-12-14"), sira: 4, oyuncu: 9 },
      { bas: g("2026-12-07"), sira: 1, oyuncu: 9 },
    ];
    const o = donemOzeti(k, paket, simdi, donem, lig)!;
    expect(o).toMatchObject({
      baslik: "Haftanın özeti",
      aralik: "14–20 Aralık",
      rozetSayisi: 3,
      rozetler: ["ilk-isik", "ilk-cicek", "tam-hafta"],
      cicek: 3,
      gunes: 150,
      enIyiSira: { sira: 4, oyuncu: 9 },
    });
    expect(o.siradaki).toMatchObject({ birim: expect.any(String) });
    expect(o.siradaki!.kalan).toBeGreaterThan(0);
  });

  it("aylık: pazarı o aya düşen haftaların en iyi sırası; misafirde sıra yok", () => {
    const simdi = new Date(2027, 0, 1, 10);
    const donem = ozetDonemi(simdi)!;
    const k: RozetGirdisi = { xp: 10, done: {}, istat: { [g("2026-12-05")]: { x: 10 } } };
    const lig = [
      { bas: g("2026-12-28"), sira: 1, oyuncu: 6 }, // pazarı Ocak'ta: sayılmaz
      { bas: g("2026-12-21"), sira: 3, oyuncu: 6 },
      { bas: g("2026-11-30"), sira: 2, oyuncu: 6 },
      { bas: g("2026-11-23"), sira: 1, oyuncu: 6 }, // pazarı Kasım'da
    ];
    expect(donemOzeti(k, paket, simdi, donem, lig)).toMatchObject({
      baslik: "Aralık özeti",
      aralik: "Aralık 2026",
      gunes: 10,
      enIyiSira: { sira: 2, oyuncu: 6 },
    });
    expect(donemOzeti(k, paket, simdi, donem)?.enIyiSira).toBeNull();
  });

  it("dönemde güneş ve rozet yoksa kart yok", () => {
    const simdi = new Date(2026, 11, 21, 9);
    expect(donemOzeti({ xp: 0, done: {} }, paket, simdi, ozetDonemi(simdi)!)).toBeNull();
  });
});
