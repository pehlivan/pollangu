import type { Kayit } from "./kayit";

/**
 * "Ormana gir" seviye testi her kursta kullanıcı başına bir kez yapılır (cevapları ezberleyip yeniden
 * girerek bütün seviyeleri açmayı önlemek için). Testi yapılan kurslar `orman` listesinde tutulur
 * (kurs kodu `ana-hedef`, ör. "tr-en", "en-tr"); liste ilerleme sıfırlansa da silinmez.
 * Test yalnız seviye açar, hiçbir ilerlemeyi geri almaz (`placementLevel` hep büyük olan).
 */
export const ORMAN_EN_COK = 16;
const KOD = /^[a-z]{2,3}-[a-z]{2,3}$/;

export const kursKodu = (kaynakDil: string, hedefDil: string) => `${kaynakDil}-${hedefDil}`;

/** Saklanan listeyi süzer: yalnız geçerli, tekrarsız kodlar; boşsa `undefined`. */
export function ormanCoz(ham: unknown): string[] | undefined {
  if (!Array.isArray(ham)) return undefined;
  const o = [...new Set(ham.filter((x): x is string => typeof x === "string" && KOD.test(x)))].slice(0, ORMAN_EN_COK);
  return o.length ? o : undefined;
}

/** İki listenin birleşimi (girişte bulut + yerel). */
export function ormanBirlestir(a?: string[], b?: string[]): string[] | undefined {
  return ormanCoz([...(a ?? []), ...(b ?? [])]);
}

/**
 * Etkin kursun testi yapıldı mı? `k` üst düzeyi etkin kurstur; testten önceki sürümlerde testi yapanlar
 * yalnız `placementAt` ile bilinir, onlar da yapmış sayılır.
 */
export const ormanTestiYapildi = (k: Kayit, kod: string) => !!k.orman?.includes(kod) || !!k.placementAt;

/** Etkin kursun testini yapılmış olarak işaretler. */
export function ormanTestiIsaretle(k: Kayit, kod: string): Kayit {
  const orman = ormanBirlestir(k.orman, [kod]);
  return orman ? { ...k, orman } : k;
}

/**
 * Bahçe'deki "Ormana gir" kartı: kursun testi var, henüz yapılmadı ve kullanıcı kartı gizlemedi.
 * Testten önce ilerlemesi olan (karşılamadaki "Ormana gir"i hiç görmeyen) kullanıcılar ve sonradan
 * yeni kurs ekleyenler testi buradan bir kez yapabilir.
 */
export const ormanKartiGosterilsinMi = (k: Kayit, kod: string, testVar: boolean, gizlenen: string[]) =>
  testVar && !ormanTestiYapildi(k, kod) && !gizlenen.includes(kod);

/** "İlerlemeyi sıfırla": her şey silinir, yalnız testi yapılan kurslar kalır (test geri gelmez). */
export function sifirlanmisKayit(k: Kayit): Kayit | null {
  const orman = ormanCoz(k.orman);
  return orman ? { xp: 0, lang: "en", done: {}, orman } : null; // bosKayit() + orman (döngüsel içe aktarma yok)
}
