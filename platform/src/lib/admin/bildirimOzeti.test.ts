import { describe, expect, it } from "vitest";
import type { BildirimKaydi } from "@/lib/bildirim/bildirim";
import { bildirimOzeti } from "./bildirimOzeti";
import type { KullaniciOzeti } from "./ozet";
import { tarihGun } from "./zaman";

const BUGUN = tarihGun("2026-12-22")!;
const ms = (t: string) => Date.parse(t);

const k = (uid: string, sonAktifGun: number | null, ad: string | null = uid): KullaniciOzeti =>
  ({ uid, ad, eposta: `${uid}@ornek.com`, sonAktifGun, seri: 2, cicek: 5 }) as KullaniciOzeti;

const kayit = (cihaz: number, ilk: number | null, h?: string): BildirimKaydi => ({
  cihaz,
  ilk,
  son: ilk,
  durum: h ? { h } : {},
});

describe("bildirimOzeti", () => {
  const kullanicilar = [
    k("ayse", BUGUN),
    k("mehmet", BUGUN - 3),
    k("can", BUGUN - 20),
    k("zeynep", null),
    k("eski", BUGUN - 1),
  ];
  const kayitlar = new Map<string, BildirimKaydi>([
    ["ayse", kayit(2, ms("2026-12-20T18:00:00Z"), "2026-12-21")],
    ["can", kayit(1, ms("2026-12-01T10:00:00Z"), "2026-12-05")],
    // Aboneliği silinmiş (belirteçleri geçersiz olmuş) ama durum belgesi kalmış kullanıcı: kapalı sayılır.
    ["eski", kayit(0, null, "2026-12-19")],
  ]);
  const o = bildirimOzeti(kullanicilar, kayitlar, BUGUN);

  it("açık / kapalı sayar, oranı ve cihazları hesaplar", () => {
    expect(o.hesap).toBe(5);
    expect(o.acik).toBe(2);
    expect(o.kapali).toBe(3);
    expect(o.oran).toBeCloseTo(0.4);
    expect(o.cihaz).toBe(3);
  });

  it("listeler son aktifliğe göre sıralı; açık olanlarda cihaz ve son hatırlatma", () => {
    expect(o.acikListe.map((s) => s.uid)).toEqual(["ayse", "can"]);
    expect(o.kapaliListe.map((s) => s.uid)).toEqual(["eski", "mehmet", "zeynep"]);
    expect(o.acikListe[0]).toMatchObject({ cihaz: 2, sonHatirlatma: "2026-12-21" });
    expect(o.kapaliListe[0]).toMatchObject({ cihaz: 0, acilis: null });
  });

  it("son 7 gün: aktiflerin açık/kapalı dağılımı, hatırlatma alan ve yeni açan", () => {
    expect(o.aktif7).toEqual({ acik: 1, kapali: 2 });
    // ayse 21'inde, eski 19'unda hatırlatma aldı; can'ınki 7 günden eski.
    expect(o.hatirlatma7).toBe(2);
    expect(o.yeni7).toBe(1);
  });

  it("kullanıcı yoksa oran yok", () => {
    expect(bildirimOzeti([], new Map(), BUGUN).oran).toBeNull();
  });
});
