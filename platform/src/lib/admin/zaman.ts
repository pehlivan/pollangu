/** Yönetici panelinin tarih yardımcıları. Panel Türkiye saatine göre gün sayar. */

export const SAAT_DILIMI = "Europe/Istanbul";
const GUN_MS = 864e5;

/** Verilen anın, saat dilimindeki takvim gününün numarası (1970'ten beri gün; uygulamadaki `gunNo` ile aynı ölçek). */
export function gunNoTz(ms: number, tz = SAAT_DILIMI): number {
  const [y, a, g] = new Date(ms).toLocaleDateString("sv-SE", { timeZone: tz }).split("-").map(Number);
  return Math.round(Date.UTC(y!, a! - 1, g!) / GUN_MS);
}

/** Gün numarası → "YYYY-AA-GG". */
export const gunTarihi = (gun: number) => new Date(gun * GUN_MS).toISOString().slice(0, 10);

/** "YYYY-AA-GG" → gün numarası; geçersizse `null`. */
export function tarihGun(t: string | undefined | null): number | null {
  if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return null;
  const ms = Date.parse(t + "T00:00:00Z");
  return Number.isFinite(ms) ? Math.round(ms / GUN_MS) : null;
}

/** Gün numarası → "11 Ara" gibi kısa Türkçe etiket. */
export const gunEtiketi = (gun: number, yil = false) =>
  new Date(gun * GUN_MS).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    ...(yil ? { year: "numeric" } : {}),
    timeZone: "UTC",
  });

/** Gün numarasının haftanın günü (0 = Pazartesi … 6 = Pazar). */
export const haftaGunu = (gun: number) => (new Date(gun * GUN_MS).getUTCDay() + 6) % 7;
export const HAFTA_GUNLERI = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

export type Aralik = { kod: string; bas: number; bit: number; etiket: string };

export const ARALIKLAR = [
  { kod: "bugun", etiket: "Bugün", gun: 1 },
  { kod: "7", etiket: "Son 7 gün", gun: 7 },
  { kod: "30", etiket: "Son 30 gün", gun: 30 },
  { kod: "90", etiket: "Son 90 gün", gun: 90 },
  { kod: "365", etiket: "Son 12 ay", gun: 365 },
] as const;

/** Adres parametrelerinden tarih aralığı. Varsayılan son 30 gün; özel aralık en fazla 2 yıl. */
export function aralikCoz(p: { aralik?: string; bas?: string; bit?: string }, bugun: number): Aralik {
  if (p.aralik === "ozel") {
    let bas = tarihGun(p.bas);
    let bit = tarihGun(p.bit) ?? bugun;
    if (bas !== null) {
      if (bas > bit) [bas, bit] = [bit, bas];
      bit = Math.min(bit, bugun);
      bas = Math.max(bas, bit - 730);
      return { kod: "ozel", bas, bit, etiket: `${gunEtiketi(bas, true)} – ${gunEtiketi(bit, true)}` };
    }
  }
  const a = ARALIKLAR.find((x) => x.kod === p.aralik) ?? ARALIKLAR[2];
  return { kod: a.kod, bas: bugun - a.gun + 1, bit: bugun, etiket: a.etiket };
}

/** Aralık uzunsa grafikte günler haftaya/aya toplanır. */
export function kova(aralik: Aralik): "gun" | "hafta" | "ay" {
  const n = aralik.bit - aralik.bas + 1;
  return n <= 62 ? "gun" : n <= 200 ? "hafta" : "ay";
}

/** Bir günün kovasının başlangıç günü. */
export function kovaBasi(gun: number, k: "gun" | "hafta" | "ay"): number {
  if (k === "gun") return gun;
  if (k === "hafta") return gun - haftaGunu(gun);
  const d = new Date(gun * GUN_MS);
  return Math.round(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / GUN_MS);
}

/** Aralıktaki kova başlangıçları, sırayla. */
export function kovalar(aralik: Aralik, k: "gun" | "hafta" | "ay"): number[] {
  const o: number[] = [];
  for (let g = aralik.bas; g <= aralik.bit; g++) {
    const b = kovaBasi(g, k);
    if (o[o.length - 1] !== b) o.push(b);
  }
  return o;
}

export function kovaEtiketi(b: number, k: "gun" | "hafta" | "ay") {
  if (k === "ay")
    return new Date(b * GUN_MS).toLocaleDateString("tr-TR", { month: "short", year: "2-digit", timeZone: "UTC" });
  return gunEtiketi(b);
}

/** Türkiye saatine göre bugünün gün numarası. */
export const bugunNo = () => gunNoTz(Date.now());
