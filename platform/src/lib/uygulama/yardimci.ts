/** Fisher–Yates karıştırma (yeni dizi döner). */
export function karistir<T>(dizi: readonly T[], rastgele: () => number = Math.random): T[] {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Yaprakların açılma sırası: tepeden başlayıp iki yana dönüşümlü (0, 1, n-1, 2, n-2 ...). */
export function yaprakSirasi(n: number): number[] {
  const o = n > 0 ? [0] : [];
  for (let i = 1; o.length < n; i++) {
    o.push(i);
    if (o.length < n) o.push(n - i);
  }
  return o;
}

/** Metni kelime sınırlarından en fazla `enFazla` karakterlik satırlara böler. */
export function satirlaraBol(metin: string, enFazla: number): string[] {
  const satirlar: string[] = [];
  let satir = "";
  for (const k of metin.split(" ")) {
    if (`${satir} ${k}`.trim().length > enFazla && satir) {
      satirlar.push(satir);
      satir = k;
    } else satir = `${satir} ${k}`.trim();
  }
  if (satir) satirlar.push(satir);
  return satirlar;
}

/** Dil kodu → konuşma sentezi/tanıma için yerel ayar. */
export const SES_DILLERI: Record<string, string> = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  ru: "ru-RU",
  ar: "ar-SA",
  tr: "tr-TR",
};

/** Dil seçimi ekranındaki diller. `bayrak` yoksa CSS ile çizilir. */
export const DILLER: Record<string, { ad: string; bayrak?: string }> = {
  en: { ad: "İngilizce", bayrak: "usa" },
  es: { ad: "İspanyolca", bayrak: "spain" },
  fr: { ad: "Fransızca", bayrak: "fr" },
  de: { ad: "Almanca" },
  it: { ad: "İtalyanca" },
  ru: { ad: "Rusça", bayrak: "rs" },
  ar: { ad: "Arapça", bayrak: "arb" },
  tr: { ad: "Türkçe", bayrak: "tr" },
};
