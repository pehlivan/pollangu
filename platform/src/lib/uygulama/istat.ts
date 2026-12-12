import type { Beceri } from "@/lib/uygulama/kayit";

/**
 * Beceri istatistikleri (yönetici paneli için). Öğrenme akışını değiştirmez; yalnızca olanı sayar.
 *
 * Gün numarası → { x: o gün kazanılan XP, b: { "<seviye><beceri harfi>": sayaçlar } }.
 * Sayaçlar dizisi: [doğru, yanlış deneme, atlanan (2 yanlıştan sonra gösterilen), başlanan çiçek,
 * biten çiçek, yaklaşık çalışma saniyesi]. Firestore'da `users/{uid}/istat/gunluk` belgesinde durur
 * (ana ilerleme belgesinden ayrı: bu belgenin yazılamaması ilerleme eşitlemesini etkilemez).
 */
export type Sayaclar = [number, number, number, number, number, number];
export type GunIstat = { x?: number; b?: Record<string, Sayaclar> };
export type Istat = Record<string, GunIstat>;

export const SAYAC = { dogru: 0, yanlis: 1, atlanan: 2, baslanan: 3, biten: 4, saniye: 5 } as const;
export type SayacAdi = keyof typeof SAYAC;

export const BECERI_HARFI: Record<Beceri, string> = { listening: "l", reading: "r", writing: "w", speaking: "s" };
export const HARF_BECERI: Record<string, Beceri> = { l: "listening", r: "reading", w: "writing", s: "speaking" };

/** Saklanan en fazla gün (Firestore kuralı da bunu sınırlar). */
export const ISTAT_GUN_SINIRI = 120;
/** İki cevap arasındaki süre bundan uzunsa ara verilmiş sayılır (süreye bu kadarı eklenir). */
export const AZAMI_ADIM_SN = 90;

const bos = (): Sayaclar => [0, 0, 0, 0, 0, 0];
const sayi = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

/** Yalnızca son `ISTAT_GUN_SINIRI` günü tutar. */
export function istatKirp(istat: Istat): Istat {
  const gunler = Object.keys(istat)
    .filter((g) => /^\d{5}$/.test(g))
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, ISTAT_GUN_SINIRI);
  return Object.fromEntries(gunler.map((g) => [g, istat[g]!]));
}

/** Bir sayacı artırır, günlük XP'yi `xp` kadar değiştirir (eksi olabilir; yeni nesne döner). */
export function istatEkle(
  istat: Istat | undefined,
  gun: number,
  seviye: number,
  beceri: Beceri,
  degisim: Partial<Record<SayacAdi, number>>,
  xp = 0,
): Istat {
  const anahtar = `${seviye}${BECERI_HARFI[beceri]}`;
  const g = String(gun);
  const eski = istat?.[g] ?? {};
  const s = [...(eski.b?.[anahtar] ?? bos())] as Sayaclar;
  for (const [ad, n] of Object.entries(degisim) as [SayacAdi, number][]) s[SAYAC[ad]] += Math.max(0, Math.round(n));
  const yeniGun: GunIstat = { ...eski, b: { ...eski.b, [anahtar]: s } };
  // Yanlış cevapta xp eksidir (lig puanı da düşer); günlük toplam sıfırın altına inmez.
  if (xp) {
    const x = Math.max(0, (eski.x ?? 0) + Math.round(xp));
    if (x > 0) yeniGun.x = x;
    else delete yeniGun.x;
  }
  return istatKirp({ ...istat, [g]: yeniGun });
}

/** Ham veriyi (Firestore/localStorage) güvenli biçime çevirir; bozuk alanlar düşer. */
export function istatCoz(ham: unknown): Istat {
  if (!ham || typeof ham !== "object") return {};
  const o: Istat = {};
  for (const [g, v] of Object.entries(ham as Record<string, unknown>)) {
    if (!/^\d{5}$/.test(g) || !v || typeof v !== "object") continue;
    const gv = v as { x?: unknown; b?: unknown };
    const gun: GunIstat = {};
    if (sayi(gv.x)) gun.x = sayi(gv.x);
    if (gv.b && typeof gv.b === "object") {
      for (const [a, s] of Object.entries(gv.b as Record<string, unknown>)) {
        if (!/^[0-4][lrws]$/.test(a) || !Array.isArray(s)) continue;
        (gun.b ??= {})[a] = [0, 1, 2, 3, 4, 5].map((i) => sayi(s[i])) as Sayaclar;
      }
    }
    o[g] = gun;
  }
  return istatKirp(o);
}

/** İki cihazın istatistiğini birleştirir: her hücrede büyük olan kalır (aynı veri iki kez sayılmaz). */
export function istatBirlestir(a: Istat | undefined, b: Istat | undefined): Istat {
  const o: Istat = {};
  for (const g of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) {
    const x = a?.[g] ?? {};
    const y = b?.[g] ?? {};
    const gun: GunIstat = {};
    const xp = Math.max(x.x ?? 0, y.x ?? 0);
    if (xp) gun.x = xp;
    for (const k of new Set([...Object.keys(x.b ?? {}), ...Object.keys(y.b ?? {})])) {
      const p = x.b?.[k] ?? bos();
      const q = y.b?.[k] ?? bos();
      (gun.b ??= {})[k] = p.map((v, i) => Math.max(v, q[i]!)) as Sayaclar;
    }
    o[g] = gun;
  }
  return istatKirp(o);
}
