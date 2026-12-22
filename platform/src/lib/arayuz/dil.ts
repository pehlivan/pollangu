import { EN } from "./en";

/**
 * Arayüz dili: öğrenme uygulamasının metinleri Türkçe yazılır ve `tx("…")` ile sarılır. Ana dili İngilizce
 * olan (İngilizce → Türkçe kursu) kullanıcıda `tx` İngilizce karşılığı verir; sözlükte yoksa Türkçe kalır
 * (test, sarılmış her metnin karşılığı olduğunu denetler). Türkçe kullanıcı için hiçbir şey değişmez.
 *
 * Dil, uygulama kökünde (`Uygulama`) her çizimde `arayuzDiliAyarla(kayit.native)` ile ayarlanır; React
 * çocukları ebeveynden sonra çizdiği için alt bileşenler aynı çizimde doğru dili görür.
 */
export type ArayuzDili = "tr" | "en";

let dil: ArayuzDili = "tr";

/** Ana dil koduna göre arayüz dili: yalnız "en" İngilizce arayüz açar. */
export const arayuzDiliAyarla = (native: string | undefined): void => {
  dil = native === "en" ? "en" : "tr";
};

export const arayuzDili = (): ArayuzDili => dil;

/** Metnin verilen dildeki karşılığı (saf; sunucu da kullanır). `{ad}` yer tutucuları `degerler`den. */
export function cevir(metin: string, hedef: ArayuzDili, degerler?: Record<string, string | number>): string {
  const s = hedef === "en" ? (EN[metin] ?? metin) : metin;
  return degerler ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(degerler[k] ?? `{${k}}`)) : s;
}

/** Metnin arayüz dilindeki karşılığı. `{ad}` yer tutucuları `degerler`den doldurulur. */
export const tx = (metin: string, degerler?: Record<string, string | number>): string => cevir(metin, dil, degerler);

/** Tarih/sayı biçimi için yerel ayar. */
export const yerel = (): string => (dil === "en" ? "en-GB" : "tr-TR");
