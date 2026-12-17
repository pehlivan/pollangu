/**
 * Sesli okumanın yaklaşık süresi (ms). Tarayıcı okumanın bittiğini bildirmezse
 * (bazı Safari/Android sürümleri `onend` göndermez) bir sonraki cümle en geç bu
 * süre sonunda başlar; böylece iki cümle asla üst üste binmez, akış da takılmaz.
 */
export function okumaSuresiMs(metin: string, hiz = 1): number {
  const harf = metin.trim().length;
  if (!harf) return 0;
  const h = hiz > 0 ? hiz : 1;
  // Ortalama İngilizce konuşma ≈ 14 harf/sn (hız 1); başlangıç gecikmesi için 400 ms pay.
  return Math.min(8000, Math.round(400 + ((harf / 14) * 1000) / h));
}

/** Yavaş okumada bir parçadaki en fazla kelime. */
const YAVAS_GRUP = 3;

/**
 * Yavaş okumanın parçaları: ikişer üçer kelimelik gruplar (tek kelime doğal duyulmaz; iPhone/Android
 * tek başına "I"yı "capital I" diye okur). Önce noktalamada (, ; : . ? !) bölünür, sonra her bölüm
 * eşit gruplara ayrılır; cümle tek kelimeyse olduğu gibi kalır. Tek başına işaret atılır.
 */
export function yavasParcalar(metin: string): string[] {
  const bolumler: string[][] = [[]];
  for (const k of metin.split(/\s+/).filter((k) => /[\p{L}\p{N}]/u.test(k))) {
    bolumler.at(-1)!.push(k);
    if (/[,;:.?!،؛؟]$/.test(k)) bolumler.push([]);
  }
  const tum = bolumler.filter((b) => b.length);
  const parcalar: string[] = [];
  tum.forEach((b, i) => {
    // Tek kelimelik bölüm (ör. "Yes,") yanındakine eklenir.
    if (b.length === 1 && tum.length > 1) {
      if (i + 1 < tum.length) tum[i + 1]!.unshift(...b);
      else if (parcalar.length) parcalar[parcalar.length - 1] += " " + b[0];
      else parcalar.push(b[0]!);
      return;
    }
    const adet = Math.ceil(b.length / YAVAS_GRUP);
    let bas = 0;
    for (let g = 0; g < adet; g++) {
      const boy = Math.ceil((b.length - bas) / (adet - g));
      parcalar.push(b.slice(bas, bas + boy).join(" "));
      bas += boy;
    }
  });
  return parcalar;
}

/**
 * Sese gidecek metin. Telefon sesleri (iPhone/Android) tek başına büyük "I"yı harf adıyla
 * ("capital I") okur; İngilizcede yalnız "I" okunacaksa küçük harfle gönderilir ("i" → /aɪ/).
 */
export function seseUygun(metin: string, dil: string): string {
  return dil.toLowerCase().startsWith("en") && /^\s*I[.!?]?\s*$/.test(metin) ? metin.replace("I", "i") : metin;
}
