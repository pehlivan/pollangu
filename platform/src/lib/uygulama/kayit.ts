import { z } from "zod";
import { doneBirlestir, type Ilerleme } from "@/lib/ogrenme/ilerleme";
import type { Istat } from "@/lib/uygulama/istat";
import { bahceCoz, type KelimeBahcesi } from "@/lib/kelime/bahce";
import { ligAyarCoz, type LigAyari } from "@/lib/lig/lig";

/**
 * Tarayıcıda saklanan uygulama durumu (misafir modu). Eski sitedeki `localStorage["pollangu"]`
 * ile birebir aynı biçimdedir; eski siteden gelen kullanıcının ilerlemesi kaybolmaz.
 */
export type Kayit = Ilerleme & {
  /** Öğrenilen (hedef) dil kodu. */
  lang: string;
  /** Ana dil kodu. */
  native?: string;
  guest?: 1;
  /** İlk çiçek tamamlandı (tohum akışı bitti). */
  seeded?: 1;
  profile?: { u: string; a?: string; j?: string };
  /** Son oynanan çiçek: seviye ve kalıp indeksi. */
  last?: { lv: number; k: number };
  mode?: Beceri;
  /** Doğru cevapta otomatik sesli okuma (false = kapalı). */
  auto?: boolean;
  placementScore?: number;
  placementAt?: string;
  /**
   * Bugün kazanılan XP (yalnız bu cihazda; buluta yazılmaz, Firestore kuralında yok).
   * `d` yerel tarih (YYYY-AA-GG); başka güne aitse bugün 0 sayılır.
   */
  bugun?: { d: string; xp: number };
  /**
   * Beceri istatistikleri (yönetici paneli için, bkz. `istat.ts`). Ana belgeye yazılmaz;
   * girişliyse ayrı `users/{uid}/istat/gunluk` belgesiyle eşitlenir.
   */
  istat?: Istat;
  /**
   * Kelime Bahçem (bkz. `lib/kelime/bahce.ts`). Ana belgeye yazılmaz; girişliyse ayrı
   * `users/{uid}/kelime/bahce` belgesiyle eşitlenir. Yedek koduyla birlikte taşınır.
   */
  kelime?: KelimeBahcesi;
  /**
   * Lig ayarı: seçilen çiçek avatarı (`a`) ve "Sıralamada görünme" (`g`). Ana belgeye yazılmaz;
   * girişliyse ayrı `users/{uid}/lig/ayar` belgesiyle eşitlenir (bkz. `lib/lig/lig.ts`).
   */
  lig?: LigAyari;
};

export const BECERILER = ["reading", "listening", "writing", "speaking"] as const;
export type Beceri = (typeof BECERILER)[number];

export const DEPO_ANAHTARI = "pollangu";

export const bosKayit = (): Kayit => ({ xp: 0, lang: "en", done: {} });

/** Bilinmeyen alanları korur, yalnızca uygulamanın dayandığı alanları denetler. */
const KayitSema = z
  .object({
    xp: z.number().finite().nonnegative(),
    done: z.record(z.string(), z.union([z.literal(true), z.number()])),
  })
  .loose();

/** Ham veriyi (localStorage, yedek kodu) kayda çevirir; bozuksa `null`. */
export function kayitCoz(ham: unknown): Kayit | null {
  const s = KayitSema.safeParse(ham);
  if (!s.success) return null;
  const k = { ...bosKayit(), ...(s.data as Partial<Kayit>) } as Kayit;
  if (k.mode && !BECERILER.includes(k.mode)) delete k.mode;
  if (k.kelime !== undefined) k.kelime = bahceCoz(k.kelime);
  if (k.lig !== undefined) k.lig = ligAyarCoz(k.lig);
  return k;
}

/** localStorage içeriğini okur; boş ya da bozuksa boş kayıt döner. */
export function kayitOku(metin: string | null): Kayit {
  if (!metin) return bosKayit();
  try {
    return kayitCoz(JSON.parse(metin)) ?? bosKayit();
  } catch {
    return bosKayit();
  }
}

/** UTF-8 güvenli base64 (eski sitedeki `btoa(unescape(encodeURIComponent(...)))` ile aynı çıktı). */
function base64Kodla(metin: string): string {
  let ikili = "";
  for (const b of new TextEncoder().encode(metin)) ikili += String.fromCharCode(b);
  return btoa(ikili);
}

function base64Coz(kod: string): string {
  const ikili = atob(kod);
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(ikili, (c) => c.charCodeAt(0)));
}

/** Misafir ilerlemesini başka cihaza taşımak için yedek kodu. */
export const yedekKodu = (kayit: Kayit): string => base64Kodla(JSON.stringify(kayit));

/** Yedek kodunu çözer; geçersizse `null`. */
export function yedektenYukle(kod: string): Kayit | null {
  try {
    return kayitCoz(JSON.parse(base64Coz(kod.trim())));
  } catch {
    return null;
  }
}

/**
 * Buluta (Firestore `users/{uid}`) yazılan alanlar. Eski sitedeki `CLOUD` listesi ve
 * `firestore.rules` içindeki `gecerliIlerleme` ile aynı tutulmalı.
 */
export const BULUT_ALANLARI = [
  "xp",
  "done",
  "lang",
  "native",
  "streak",
  "profile",
  "mode",
  "last",
  "placementLevel",
  "placementScore",
  "placementAt",
  "guest",
  "seeded",
  "auto",
] as const;

/** Kaydı Firestore kuralına uyan bir belgeye çevirir (bilinmeyen ve boş alanlar düşer, xp tam sayı). */
export function bulutBelgesi(k: Kayit): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  for (const a of BULUT_ALANLARI) {
    const v = (k as Record<string, unknown>)[a];
    if (v !== undefined && v !== null) o[a] = v;
  }
  o.xp = Math.max(0, Math.round(Number(k.xp) || 0));
  return JSON.parse(JSON.stringify(o)) as Record<string, unknown>;
}

/**
 * Girişte bulut ve yerel kayıt birleşir (eski siteyle aynı kural): tamamlanan cümleler birleşir,
 * XP büyük olan, seri daha yeni/uzun olan; diğer alanlarda bulut önceliklidir, bulutta yoksa yerel kalır.
 * Böylece misafirken yapılan ilerleme hesaba taşınır, hiçbir taraf kaybolmaz.
 */
/** Yerel kaydın hangi hesaba ait olduğunu tutan localStorage anahtarı (misafir kaydında yok). */
export const SAHIP_ANAHTARI = "pollangu-sahip";

/**
 * Girişte buluta birleştirilecek yerel kayıt. Sahipsiz (misafir) kayıt hesaba taşınır;
 * başka bir hesaba ait kayıt ise bu hesaba asla karışmaz (aynı cihazda hesap değiştirme).
 */
export function birlesecekYerel<T>(yerel: T, sahip: string | null, uid: string): T | null {
  return !sahip || sahip === uid ? yerel : null;
}

export function kayitBirlestir(yerel: Kayit, bulut: Kayit | null): Kayit {
  if (!bulut) return yerel;
  const tanimli = Object.fromEntries(Object.entries(bulut).filter(([, v]) => v !== undefined)) as Partial<Kayit>;
  const seri = [yerel.streak, bulut.streak]
    .filter((s): s is NonNullable<Kayit["streak"]> => !!s)
    .sort((a, b) => (a.last === b.last ? b.n - a.n : a.last < b.last ? 1 : -1))[0];
  const sonuc: Kayit = {
    ...yerel,
    ...tanimli,
    done: doneBirlestir(bulut.done, yerel.done),
    xp: Math.max(yerel.xp || 0, bulut.xp || 0),
  };
  if (seri) sonuc.streak = seri;
  if (yerel.placementLevel !== undefined || bulut.placementLevel !== undefined)
    sonuc.placementLevel = Math.max(yerel.placementLevel ?? 0, bulut.placementLevel ?? 0);
  return sonuc;
}
