/**
 * Toleranslı cevap kontrolü: büyük/küçük harf, noktalama, aksan ve küçük yazım hataları kabul edilir.
 * Eski sitedeki norm/lev/same ile aynı davranır; tek fark, Latin dışı harfler (Kiril, Arap...) de korunur.
 */

/** Karşılaştırma için metni sadeleştirir. `toLowerCase` dil-bağımsızdır: "I" asla "ı" olmaz. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Levenshtein düzenleme uzaklığı. */
export function levenshtein(a: string, b: string): number {
  const m = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let onceki = m[0]!;
    m[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = m[j]!;
      m[j] = Math.min(m[j]! + 1, m[j - 1]! + 1, onceki + (a[i - 1] === b[j - 1] ? 0 : 1));
      onceki = t;
    }
  }
  return m[b.length]!;
}

/**
 * Cevap doğru mu? `beklenen` uzunluğunun 1/8'i kadar (en az 1) hata kabul edilir.
 * `ekTolerans`: konuşma tanıma gibi daha gürültülü girdiler için ek pay.
 */
export function cevapDogruMu(verilen: string, beklenen: string, ekTolerans = 0): boolean {
  const a = normalize(verilen);
  const b = normalize(beklenen);
  if (!a) return false;
  if (a === b || a.replace(/'/g, "") === b.replace(/'/g, "")) return true;
  return levenshtein(a, b) <= Math.max(1, Math.floor(b.length / 8)) + ekTolerans;
}
