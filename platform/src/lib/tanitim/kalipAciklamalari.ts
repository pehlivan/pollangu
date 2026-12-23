import { z } from "zod";
import en from "../../../icerik/kalip-aciklamalari/tr-en.json";
import { KALIP_ADRESLERI } from "./kalipAdresleri";

/**
 * Kalıp sayfalarının elle yazılmış Türkçe açıklamaları (`icerik/kalip-aciklamalari/tr-<dil>.json`):
 * ne anlama gelir, ne zaman kullanılır, Türkçe konuşanların sık yaptığı hata, benzer kalıptan farkı.
 * Metinde `*…*` arası hedef dildedir (sayfada `lang` ile gösterilir, İ/I hatası olmasın diye).
 * Açıklaması olmayan kalıp sayfası yalnız paketteki cümleleri gösterir.
 */

const Metin = z.string().trim().min(40).max(420);
const Aciklama = z.object({
  anlam: Metin,
  kullanim: Metin,
  hata: Metin,
  fark: z.object({ kalip: z.string().min(1), metin: Metin }),
});
export type KalipAciklamasi = z.infer<typeof Aciklama>;

const Dosya = z.record(z.string(), Aciklama);

export const KALIP_ACIKLAMALARI: Record<string, Record<string, KalipAciklamasi>> = {
  en: Dosya.parse(en),
};

export const kalipAciklamasi = (kod: string, anahtar: string): KalipAciklamasi | undefined =>
  KALIP_ACIKLAMALARI[kod]?.[anahtar];

/** `*…*` işaretli parçalar: hedef dil (true) ve Türkçe (false) sırayla. */
export function vurguParcalari(metin: string): { metin: string; hedef: boolean }[] {
  return metin
    .split("*")
    .map((m, i) => ({ metin: m, hedef: i % 2 === 1 }))
    .filter((p) => p.metin.length > 0);
}

/**
 * Tanıtım sayfalarında doğrudan bağlanan sık kullanılan kalıplar (arama motoru kalıp sayfalarını
 * daha kolay bulsun diye). Sıra önemlidir: ana sayfa her dilin ilk birkaçını gösterir.
 */
export const ONE_CIKAN_KALIPLAR: Record<string, string[]> = {
  en: [
    "I am",
    "There is a",
    "I like",
    "I want to",
    "I have",
    "I can",
    "I will",
    "I am going to",
    "You should",
    "I have to",
    "I would like",
    "I used to",
    "Could you",
    "I think",
    "Have you ever",
    "If I were you I would",
  ],
  es: [
    "Soy",
    "Estoy",
    "Hay",
    "Me gusta",
    "Quiero",
    "Necesito",
    "Tengo",
    "Puedo",
    "Voy a",
    "Tengo que",
    "Me gustaría",
    "¿Cuánto cuesta",
    "Ayer",
    "Creo que",
    "Gracias por",
    "Me interesa",
  ],
};

/** Öne çıkan kalıplar adresleriyle; `enFazla` verilirse ilk o kadarı. */
export function oneCikanKaliplar(kod: string, enFazla?: number): { kalip: string; slug: string }[] {
  const adresler = KALIP_ADRESLERI[kod]?.adresler ?? {};
  return (ONE_CIKAN_KALIPLAR[kod] ?? [])
    .slice(0, enFazla)
    .map((kalip) => ({ kalip, slug: adresler[kalip]! }))
    .filter((k) => k.slug);
}
