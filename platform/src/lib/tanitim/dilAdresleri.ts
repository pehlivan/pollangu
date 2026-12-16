/* Bağımlılıksız: next.config.ts de okur (yönlendirmeler). */

/**
 * Tanıtımdaki dil sayfalarının adresleri (pollangu.com/ingilizce …), sitedeki sırayla.
 * Hangi dillerin gösterileceğini yayındaki paketler belirler (`hazirDiller`); burada yalnız adres durur.
 */
export const DIL_ADRESLERI: Record<string, string> = {
  en: "ingilizce",
  es: "ispanyolca",
  de: "almanca",
  fr: "fransizca",
  it: "italyanca",
  ru: "rusca",
  ar: "arapca",
};
