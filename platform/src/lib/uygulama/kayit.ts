import { z } from "zod";
import { doneBirlestir, type Ilerleme } from "@/lib/ogrenme/ilerleme";
import { puanBirlestir, puanlarCoz } from "@/lib/ogrenme/cicekPuani";
import type { Istat } from "@/lib/uygulama/istat";
import { bahceCoz, type KelimeBahcesi } from "@/lib/kelime/bahce";
import { rozetKaydiCoz, type RozetKaydi } from "@/lib/rozet/rozetKaydi";
import { ligAyarCoz, type LigAyari } from "@/lib/lig/lig";
import { sinavCoz, type SinavIlerlemesi } from "@/lib/sinav/ilerleme";
import { toeflCoz, type ToeflIlerlemesi } from "@/lib/sinav/toeflIlerleme";
import { ieltsCoz, type IeltsIlerlemesi } from "@/lib/sinav/ieltsIlerleme";
import { ormanBirlestir, ormanCoz } from "@/lib/uygulama/ormanTesti";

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
  /** "Ormana gir" testi yapılan kurslar (`ana-hedef`); sıfırlamada silinmez (bkz. `ormanTesti.ts`). */
  orman?: string[];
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
  /**
   * Rozetler (bkz. `lib/rozet/rozetKaydi.ts`). Ana belgeye yazılmaz; girişliyse ayrı
   * `users/{uid}/rozet/kayit` belgesiyle eşitlenir.
   */
  rozet?: RozetKaydi;
  /**
   * Sınav Bahçeleri ilerlemesi (bkz. `lib/sinav/ilerleme.ts`). Dil kurslarından ayrıdır: seviye,
   * "Açılan çiçek", sulama serisi, XP ve lig buna bakmaz. Ana belgeye yazılmaz; girişliyse ayrı
   * `users/{uid}/sinav/yds` belgesiyle eşitlenir. TOEFL Bahçesi de ayrı: `toefl`
   * (bkz. `lib/sinav/toeflIlerleme.ts`), `users/{uid}/sinav/toefl` belgesiyle; IELTS Bahçesi `ielts`
   * (`lib/sinav/ieltsIlerleme.ts`), `users/{uid}/sinav/ielts` belgesiyle.
   */
  sinav?: { yds?: SinavIlerlemesi; toefl?: ToeflIlerlemesi; ielts?: IeltsIlerlemesi };
  /**
   * Şu an öğrenilmeyen dillerin ilerlemesi (dil kodu → o dilin kurs alanları). Üst düzeydeki
   * `done`, `last`, `placement*` her zaman etkin dilin (`lang`) kursudur; dil değişince
   * `kursDegistir` ile yer değiştirirler. XP, seri, profil ve ayarlar bütün diller için ortaktır.
   */
  kurslar?: Record<string, KursKaydi>;
};

/** Dile özgü ilerleme alanları. */
export const KURS_ALANLARI = ["done", "puan", "last", "placementLevel", "placementScore", "placementAt"] as const;
export type KursKaydi = Partial<Pick<Kayit, (typeof KURS_ALANLARI)[number]>>;

/**
 * Etkin dili değiştirir: şimdiki dilin kursu `kurslar`'a kaldırılır, yeni dilinki (yoksa boş) üste gelir.
 * Hiçbir dilin ilerlemesi kaybolmaz; aynı dile geçmek kaydı değiştirmez.
 */
export function kursDegistir(k: Kayit, lang: string): Kayit {
  const eski = k.lang || "en";
  if (eski === lang) return k;
  const kurslar = { ...k.kurslar };
  const kaldirilan: KursKaydi = {};
  for (const a of KURS_ALANLARI) if (k[a] !== undefined) (kaldirilan as Record<string, unknown>)[a] = k[a];
  if (Object.keys(kaldirilan.done ?? {}).length || Object.keys(kaldirilan).some((a) => a !== "done"))
    kurslar[eski] = kaldirilan;
  const gelen = kurslar[lang] ?? {};
  delete kurslar[lang];
  const sonuc: Kayit = { ...k, lang, done: {} };
  for (const a of KURS_ALANLARI) delete (sonuc as Record<string, unknown>)[a];
  Object.assign(sonuc, { done: {}, ...gelen });
  if (Object.keys(kurslar).length) sonuc.kurslar = kurslar;
  else delete sonuc.kurslar;
  return sonuc;
}

/** İki kursun birleşimi: tamamlananlar birleşir, seviye testi düzeyi büyük olan; öbür alanlarda `b` önceliklidir. */
function kursBirlestir(a: KursKaydi, b: KursKaydi): KursKaydi {
  const o: KursKaydi = { ...a, ...b, done: doneBirlestir(b.done ?? {}, a.done ?? {}) };
  const puan = puanBirlestir(a.puan, b.puan);
  if (puan) o.puan = puan;
  if (a.placementLevel !== undefined || b.placementLevel !== undefined)
    o.placementLevel = Math.max(a.placementLevel ?? 0, b.placementLevel ?? 0);
  return o;
}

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
  if (k.puan !== undefined) {
    const puan = puanlarCoz(k.puan);
    if (puan) k.puan = puan;
    else delete k.puan;
  }
  if (k.kelime !== undefined) k.kelime = bahceCoz(k.kelime);
  if (k.lig !== undefined) k.lig = ligAyarCoz(k.lig);
  if (k.rozet !== undefined) k.rozet = rozetKaydiCoz(k.rozet);
  if (k.sinav !== undefined) {
    const ham = k.sinav as Record<string, unknown> | null;
    const yds = sinavCoz(ham?.yds);
    const toefl = toeflCoz(ham?.toefl);
    const ielts = ieltsCoz(ham?.ielts);
    const sinav: NonNullable<Kayit["sinav"]> = {};
    if (Object.keys(yds).length) sinav.yds = yds;
    if (Object.keys(toefl).length) sinav.toefl = toefl;
    if (Object.keys(ielts).length) sinav.ielts = ielts;
    if (Object.keys(sinav).length) k.sinav = sinav;
    else delete k.sinav;
  }
  if (k.orman !== undefined) {
    const orman = ormanCoz(k.orman);
    if (orman) k.orman = orman;
    else delete k.orman;
  }
  if (k.kurslar !== undefined) {
    const kurslar = kurslarCoz(k.kurslar);
    if (kurslar) k.kurslar = kurslar;
    else delete k.kurslar;
  }
  return k;
}

const KursSema = z
  .object({
    done: z.record(z.string(), z.union([z.literal(true), z.number()])).optional(),
    puan: z.record(z.string(), z.string()).optional(),
    last: z.object({ lv: z.number().int().min(0), k: z.number().int().min(0) }).optional(),
    placementLevel: z.number().int().min(0).optional(),
    placementScore: z.number().optional(),
    placementAt: z.string().optional(),
  })
  .strip();

/** Saklanan kursları süzer: bozuk dil kayıtları atılır; hiç kalmazsa `undefined`. */
function kurslarCoz(ham: unknown): Record<string, KursKaydi> | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Record<string, KursKaydi> = {};
  for (const [dil, v] of Object.entries(ham)) {
    const s = KursSema.safeParse(v);
    if (!/^[a-z]{2,3}$/.test(dil) || !s.success) continue;
    const kurs = s.data as KursKaydi;
    const puan = puanlarCoz(kurs.puan);
    if (puan) kurs.puan = puan;
    else delete kurs.puan;
    o[dil] = kurs;
  }
  return Object.keys(o).length ? o : undefined;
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
  "puan",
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
  "kurslar",
  "orman",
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

export function kayitBirlestir(yerelHam: Kayit, bulutHam: Kayit | null): Kayit {
  if (!bulutHam) return yerelHam;
  // İki taraf farklı dillerdeyse önce ortak etkin dile çevrilir: bu cihazda o dilde ilerleme varsa
  // bu cihazın dili, yoksa hesabın dili. Kurslar sonra dil dil birleşir; hiçbir dilin ilerlemesi kaybolmaz.
  const aktif = Object.keys(yerelHam.done).length || !bulutHam.lang ? yerelHam.lang || "en" : bulutHam.lang;
  const yerel = kursDegistir(yerelHam, aktif);
  const bulut = kursDegistir(bulutHam, aktif);
  const tanimli = Object.fromEntries(Object.entries(bulut).filter(([, v]) => v !== undefined)) as Partial<Kayit>;
  const seri = [yerel.streak, bulut.streak]
    .filter((s): s is NonNullable<Kayit["streak"]> => !!s)
    .sort((a, b) => (a.last === b.last ? b.n - a.n : a.last < b.last ? 1 : -1))[0];
  const sonuc: Kayit = {
    ...yerel,
    ...tanimli,
    lang: aktif,
    done: doneBirlestir(bulut.done, yerel.done),
    xp: Math.max(yerel.xp || 0, bulut.xp || 0),
  };
  const puan = puanBirlestir(bulut.puan, yerel.puan);
  if (puan) sonuc.puan = puan;
  else delete sonuc.puan;
  if (seri) sonuc.streak = seri;
  const orman = ormanBirlestir(yerel.orman, bulut.orman);
  if (orman) sonuc.orman = orman;
  else delete sonuc.orman;
  if (yerel.placementLevel !== undefined || bulut.placementLevel !== undefined)
    sonuc.placementLevel = Math.max(yerel.placementLevel ?? 0, bulut.placementLevel ?? 0);
  const diller = new Set([...Object.keys(yerel.kurslar ?? {}), ...Object.keys(bulut.kurslar ?? {})]);
  if (diller.size) {
    sonuc.kurslar = {};
    for (const d of diller) sonuc.kurslar[d] = kursBirlestir(yerel.kurslar?.[d] ?? {}, bulut.kurslar?.[d] ?? {});
  } else delete sonuc.kurslar;
  return sonuc;
}

/**
 * Bu kayıtta daha önce çalışılmış mı (karşılama, dil seçimi ve seviye testi yeniden gösterilmez)?
 * Yalnız `seeded`/`profile`e bakmak yetmez: seviye testiyle başlayan ve profil doldurmayan öğrencide
 * ikisi de yoktur; o zaman her yeni cihazda/temiz depolamada test baştan istenirdi.
 */
export function oncedenCalisti(k: Kayit): boolean {
  return (
    !!k.profile ||
    !!k.seeded ||
    !!k.placementAt ||
    Number.isInteger(k.placementLevel) ||
    (k.xp ?? 0) > 0 ||
    Object.keys(k.done ?? {}).length > 0 ||
    Object.keys(k.kurslar ?? {}).length > 0
  );
}
