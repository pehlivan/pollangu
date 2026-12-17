import type { DonemOzeti } from "@/lib/rozet/ozet";
import { rozetBul, rozetGorseli } from "@/lib/rozet/rozet";
import { kutlamaBasligi } from "@/lib/rozet/rozetKaydi";

/**
 * Paylaşılabilir kartlar (rozet, haftalık/aylık özet, ilerleme). Burada yalnız kartın içeriği kurulur;
 * görsel (1080×1350 PNG) tarayıcıda canvas ile çizilir (`app/app/_uyg/PaylasDugmesi.tsx`).
 * Kart kişisel veri taşımaz: ad, e-posta, yaş yok; yalnız kazanılan şey ve site adresi.
 */

export const SITE_ADRESI = "pollangu.com";

export type PaylasimKarti = {
  /** Üstte küçük etiket: "YENİ ROZET", "HAFTALIK ÖZET". */
  etiket: string;
  baslik: string;
  /** Başlığın altında bir iki cümle. */
  alt?: string;
  /** Ortadaki görsel (rozet SVG'si ya da seviye bitkisi). */
  gorsel?: string;
  /** Altta sayılar: [değer, etiket]. En fazla 3. */
  sayilar: [string, string][];
  /** Paylaşım metni (sosyal ağ gönderisine eklenir). */
  metin: string;
  dosyaAdi: string;
};

const sayi = (n: number) => n.toLocaleString("tr-TR");
const dosya = (s: string) =>
  `pollangu-${s
    .toLocaleLowerCase("tr")
    .replace(/[ıİ]/g, "i")
    .replace(/[ğ]/g, "g")
    .replace(/[ü]/g, "u")
    .replace(/[ş]/g, "s")
    .replace(/[ö]/g, "o")
    .replace(/[ç]/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.png`;

/** Kazanılan rozet. `id` kademeli rozette "ad@n" biçimindedir. */
export function rozetKarti(id: string): PaylasimKarti | null {
  const b = rozetBul(id);
  if (!b) return null;
  const baslik = kutlamaBasligi(id);
  return {
    etiket: "YENİ ROZET",
    baslik,
    alt: b.desc,
    gorsel: rozetGorseli(id),
    sayilar: [],
    metin: `Pollangu'da "${baslik}" rozetini kazandım! 🌸 Çiçek Yöntemi ile ücretsiz dil öğren: https://${SITE_ADRESI}`,
    dosyaAdi: dosya(`rozet-${id.replace("@", "-")}`),
  };
}

/** Haftalık / aylık özet. */
export function ozetKarti(o: DonemOzeti): PaylasimKarti {
  const sayilar: [string, string][] = [
    [sayi(o.cicek), "çiçek 🌸"],
    [sayi(o.gunes), "güneş ☀️"],
    [sayi(o.rozetSayisi), "rozet"],
  ];
  return {
    etiket: o.tur === "ay" ? "AYLIK ÖZET" : "HAFTALIK ÖZET",
    baslik: o.baslik,
    alt: o.aralik,
    gorsel: o.rozetler[0] ? rozetGorseli(o.rozetler[0]) : undefined,
    sayilar,
    metin: `Pollangu'da ${o.tur === "ay" ? "bu ay" : "bu hafta"} ${sayi(o.cicek)} çiçek açtım, ${sayi(o.gunes)} güneş topladım! 🌸 https://${SITE_ADRESI}`,
    dosyaAdi: dosya(`${o.tur === "ay" ? "aylik" : "haftalik"}-ozet-${o.anahtar}`),
  };
}

export type IlerlemeBilgisi = {
  /** Öğrenilen dilin Türkçe adı: "İngilizce". */
  dilAdi: string;
  /** Açık en yüksek seviye. */
  seviyeAd: string;
  cef: string;
  /** Seviyenin bitki görseli. */
  gorsel?: string;
  xp: number;
  cicek: number;
  seri: number;
};

/** Genel ilerleme: "İngilizcede Filiz (A2) seviyesindeyim". */
export function ilerlemeKarti(i: IlerlemeBilgisi): PaylasimKarti {
  const baslik = `${i.seviyeAd} seviyesindeyim!`;
  return {
    etiket: `${i.dilAdi.toLocaleUpperCase("tr")} • ${i.cef}`,
    baslik,
    alt: `${i.dilAdi} bahçemde ${i.seviyeAd} (${i.cef}) seviyesine ulaştım.`,
    gorsel: i.gorsel,
    sayilar: [
      [sayi(i.cicek), "çiçek 🌸"],
      [sayi(i.xp), "XP ☀️"],
      [sayi(i.seri), "gün seri 💧"],
    ],
    metin: `Pollangu'da ${i.dilAdi} öğreniyorum: ${i.seviyeAd} (${i.cef}) seviyesine ulaştım! 🌱 Sen de Çiçek Yöntemi ile ücretsiz başla: https://${SITE_ADRESI}`,
    dosyaAdi: dosya(`ilerleme-${i.dilAdi}-${i.seviyeAd}`),
  };
}

/**
 * Metni verilen genişliğe sığacak satırlara böler (`olc`: metnin piksel genişliği). En fazla `enFazla`
 * satır; sığmayan son satır "…" ile biter. Canvas'tan bağımsız, testli.
 */
export function satirlaraBol(metin: string, genislik: number, olc: (s: string) => number, enFazla = 3): string[] {
  const kelimeler = metin.split(/\s+/).filter(Boolean);
  const satirlar: string[] = [];
  let satir = "";
  for (const k of kelimeler) {
    const aday = satir ? `${satir} ${k}` : k;
    if (olc(aday) <= genislik || !satir) satir = aday;
    else {
      satirlar.push(satir);
      satir = k;
    }
  }
  if (satir) satirlar.push(satir);
  if (satirlar.length <= enFazla) return satirlar;
  const kesik = satirlar.slice(0, enFazla);
  let son = kesik[enFazla - 1]!;
  while (son && olc(`${son}…`) > genislik) son = son.slice(0, son.lastIndexOf(" ") > 0 ? son.lastIndexOf(" ") : -1);
  kesik[enFazla - 1] = `${son}…`;
  return kesik;
}
