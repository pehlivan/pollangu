/**
 * İngilizce → Türkçe kursu (ana dili İngilizce olanlar için Türkçe) yardımcıları.
 * Türkçede kalıp üç yerde durabilir; pakette üçü de "…" boşluğuyla saklanır, `birlestir()` kurar.
 */

export const BIRLESIMLER = ["Kalıp + Kelime", "Kelime + Kalıp", "Kelime ortada"] as const;
export type Birlesim = (typeof BIRLESIMLER)[number];

/**
 * Excel'deki kalıp ve Birleşim türünden paketteki kalıp:
 * - "Kalıp + Kelime": olduğu gibi ("Bu çok"); kalıpta boşluk olmamalı.
 * - "Kelime + Kalıp": başa boşluk ("… lütfen").
 * - "Kelime ortada": "..." tek "…" olur ("Yakınlarda bir … var mı"); tam bir boşluk olmalı.
 * Uygun değilse `null`.
 */
export function kalipKur(kalip: string, birlesim: string): string | null {
  const bosluk = (kalip.match(/\.\.\.|…/g) ?? []).length;
  if (birlesim === "Kalıp + Kelime") return bosluk === 0 ? kalip : null;
  if (birlesim === "Kelime + Kalıp") return bosluk === 0 ? `… ${kalip}` : null;
  if (birlesim === "Kelime ortada") return bosluk === 1 ? kalip.replace(/\s*(?:\.\.\.|…)\s*/, " … ").trim() : null;
  return null;
}

/** Türkçe küçük harf: "I" → "ı", "İ" → "i". */
export const turkceKucuk = (s: string): string => s.toLocaleLowerCase("tr-TR");

/** Türkçeye özgü harflerin İngilizce klavyedeki karşılığı (cevap kontrolünde hoşgörü için). */
const HARFSIZ: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

/** Türkçe harfler atılmış biçim: "Meşgulüm" → "mesgulum". Karşılaştırma içindir, ekranda gösterilmez. */
export const turkceHarfsiz = (s: string): string => turkceKucuk(s).replace(/[çğıöşüâîû]/g, (h) => HARFSIZ[h]!);

/** Türkçe harf şeridi: İngilizce klavyede olmayan harfler (ekran altında, yazma kutusunun yanında). */
export const TURKCE_HARFLER = ["ç", "ğ", "ı", "İ", "ö", "ş", "ü"] as const;
