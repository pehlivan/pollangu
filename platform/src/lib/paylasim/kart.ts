import { tx, yerel } from "@/lib/arayuz/dil";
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
  /** Üstte küçük etiket: tx("YENİ ROZET"), "HAFTALIK ÖZET". */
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

const sayi = (n: number) => n.toLocaleString(yerel());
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
    etiket: tx("YENİ ROZET"),
    baslik,
    alt: tx(b.desc),
    gorsel: rozetGorseli(id),
    sayilar: [],
    metin: tx('Pollangu\'da "{baslik}" rozetini kazandım! 🌸 Çiçek Yöntemi ile ücretsiz dil öğren: {adres}', {
      baslik,
      adres: `https://${SITE_ADRESI}`,
    }),
    dosyaAdi: dosya(`rozet-${id.replace("@", "-")}`),
  };
}

/** Haftalık / aylık özet. */
export function ozetKarti(o: DonemOzeti): PaylasimKarti {
  const sayilar: [string, string][] = [
    [sayi(o.cicek), tx("çiçek 🌸")],
    [sayi(o.gunes), tx("güneş ☀️")],
    [sayi(o.rozetSayisi), tx("rozet")],
  ];
  return {
    etiket: o.tur === "ay" ? tx("AYLIK ÖZET") : tx("HAFTALIK ÖZET"),
    baslik: o.baslik,
    alt: o.aralik,
    gorsel: o.rozetler[0] ? rozetGorseli(o.rozetler[0]) : undefined,
    sayilar,
    metin: tx(
      o.tur === "ay"
        ? "Pollangu'da bu ay {cicek} çiçek açtım, {gunes} güneş topladım! 🌸 {adres}"
        : "Pollangu'da bu hafta {cicek} çiçek açtım, {gunes} güneş topladım! 🌸 {adres}",
      { cicek: sayi(o.cicek), gunes: sayi(o.gunes), adres: `https://${SITE_ADRESI}` },
    ),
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
  const baslik = tx("{seviye} seviyesindeyim!", { seviye: i.seviyeAd });
  return {
    etiket: `${i.dilAdi.toLocaleUpperCase(yerel())} • ${i.cef}`,
    baslik,
    alt: tx("{dil} bahçemde {seviye} ({cef}) seviyesine ulaştım.", { dil: i.dilAdi, seviye: i.seviyeAd, cef: i.cef }),
    gorsel: i.gorsel,
    sayilar: [
      [sayi(i.cicek), tx("çiçek 🌸")],
      [sayi(i.xp), "XP ☀️"],
      [sayi(i.seri), tx("gün seri 💧")],
    ],
    metin: tx(
      "Pollangu'da {dil} öğreniyorum: {seviye} ({cef}) seviyesine ulaştım! 🌱 Sen de Çiçek Yöntemi ile ücretsiz başla: {adres}",
      { dil: i.dilAdi, seviye: i.seviyeAd, cef: i.cef, adres: `https://${SITE_ADRESI}` },
    ),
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
