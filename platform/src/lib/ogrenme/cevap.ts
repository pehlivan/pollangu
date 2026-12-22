/**
 * Toleranslı cevap kontrolü: büyük/küçük harf, noktalama, aksan ve küçük yazım hataları kabul edilir.
 * Eski sitedeki norm/lev/same ile aynı davranır; tek fark, Latin dışı harfler (Kiril, Arap...) de korunur.
 */

/** Karşılaştırma için metni sadeleştirir. `toLowerCase` dil-bağımsızdır: "I" asla "ı" olmaz. */
export function normalize(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/ß/g, "ss")
      // Rusça: й ayrı bir harftir (и + ˘ değil); aksan atılırken korunur. Vurgu işareti (´) ve ё/е farkı yok sayılır.
      .replace(/й/g, "\uE000")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/\uE000/g, "й")
      // Türkçe: noktasız ı da i sayılır (İngilizce klavyede ı yok; ç ğ ö ş ü zaten aksan gibi atılır).
      .replace(/ı/g, "i")
      // Arapça: harekeler, tatvil ve hemze/med işaretleri karşılaştırmada yok sayılır (أ إ آ → ا);
      // ة/ه ve ى/ي karışıklığı da hata sayılmaz. Ekranda harekeler olduğu gibi kalır.
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
      .replace(/\u0629/g, "\u0647")
      .replace(/\u0649/g, "\u064A")
      .replace(/[’‘`]/g, "'")
      .replace(/[^\p{L}\p{N}' ]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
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

/**
 * Yazma becerisi: kalıp ("I am") kutuda hazır durur, öğrenci yalnız yaprak kısmını ("hungry") yazar.
 * Tüm cümleyi yazarsa da doğru sayılır. Hata payı yaprağın kendi uzunluğuna göredir; uzun bir kalıp
 * yanlış bir kelimeyi "küçük hata" diye geçirmesin.
 * Boşluklu kalıpta ("Ich … gern" + "lese … Bücher") yaprak parçaları sırayla ("lese Bücher") ya da
 * tüm cümle (`cumle`, "Ich lese gern Bücher") yazılabilir.
 */
export function yaprakCevabiDogruMu(
  verilen: string,
  kalip: string,
  kelime: string,
  cumle = `${kalip} ${kelime}`,
): boolean {
  const a = normalize(verilen);
  if (!a) return false;
  const yaprak = normalize(kelime);
  if (cevapDogruMu(a, yaprak)) return true;
  const k = normalize(kalip);
  // Kalıbı da yazdıysa (ya da kutudaki kalıbı tekrarladıysa) kalan kısım yaprakla karşılaştırılır.
  if (k && !kalip.includes("…") && (a === k || a.startsWith(`${k} `))) return cevapDogruMu(a.slice(k.length), kelime);
  // Tüm cümle, kalıpta küçük bir yazım hatasıyla ("I m hungry"): yine yaprak kadar hata payı.
  const b = normalize(cumle);
  return levenshtein(a.replace(/'/g, ""), b.replace(/'/g, "")) <= Math.max(1, Math.floor(yaprak.length / 8));
}
