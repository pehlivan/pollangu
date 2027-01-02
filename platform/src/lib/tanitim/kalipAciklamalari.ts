import { z } from "zod";
import en from "../../../icerik/kalip-aciklamalari/tr-en.json";
import { KALIP_ADRESLERI } from "./kalipAdresleri";

/**
 * Kalıp sayfalarının elle yazılmış Türkçe açıklamaları (`icerik/kalip-aciklamalari/tr-<dil>.json`):
 * ne anlama gelir, ne zaman kullanılır, Türkçe konuşanların sık yaptığı hata, benzer kalıptan farkı.
 * Metinde `*…*` arası hedef dildedir (sayfada `lang` ile gösterilir, İ/I hatası olmasın diye).
 * Açıklaması olmayan kalıp sayfası yalnız paketteki cümleleri gösterir.
 *
 * Zengin sayfa (2026-12-27: Tohum A1'in hepsi ve A2'nin ilk 10'u): ek olarak `ozet` (meta açıklamasının ilk
 * cümlesi), `formul` (yapı), `zaman` (hangi durumda, günlük/resmî) ve 3 `alistirma` (Türkçe → İngilizce,
 * cevap `<details>` ile açılır). Bunlar varsa başlık "<Kalıp> ne demek? …" olur ve sitemap tarihi
 * açıklamanın `tarih` alanından (partiler halinde eklendiği gün), yoksa `SAYFA_TARIHLERI.kalipZengin`'den gelir.
 */

const Metin = z.string().trim().min(40).max(420);
const Aciklama = z.object({
  ozet: z.string().trim().min(40).max(110).optional(),
  anlam: Metin,
  formul: z.string().trim().min(5).max(90).optional(),
  kullanim: Metin,
  zaman: Metin.optional(),
  hata: Metin,
  fark: z.object({ kalip: z.string().min(1), metin: Metin }),
  alistirma: z
    .array(z.object({ tr: z.string().trim().min(3).max(80), en: z.string().trim().min(3).max(80) }))
    .length(3)
    .optional(),
  /** Zengin metnin yayına girdiği gün (sitemap lastmod); yoksa `SAYFA_TARIHLERI.kalipZengin`. */
  tarih: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});
export type KalipAciklamasi = z.infer<typeof Aciklama>;

const Dosya = z.record(z.string(), Aciklama);

export const KALIP_ACIKLAMALARI: Record<string, Record<string, KalipAciklamasi>> = {
  en: Dosya.parse(en),
};

export const kalipAciklamasi = (kod: string, anahtar: string): KalipAciklamasi | undefined =>
  KALIP_ACIKLAMALARI[kod]?.[anahtar];

/** Zengin sayfa: özet, formül, "ne zaman" ve alıştırmaların hepsi yazılmış. */
export type ZenginAciklama = KalipAciklamasi &
  Required<Pick<KalipAciklamasi, "ozet" | "formul" | "zaman" | "alistirma">>;
export const zenginMi = (a: KalipAciklamasi | undefined): a is ZenginAciklama =>
  !!a && !!a.ozet && !!a.formul && !!a.zaman && !!a.alistirma;

/** Zengin sayfanın başlığı ve meta açıklaması (anlam ilk cümlede). */
export function zenginSayfaMetni(kalip: string, a: ZenginAciklama, cumleSayisi: number) {
  const ek = ` Nasıl kurulur, Türklerin sık hatası, alıştırma ve ${cumleSayisi} örnek cümle.`;
  return {
    baslik: `${kalip} ne demek? Kullanımı ve örnek cümleler | Pollangu`,
    aciklama: `${a.ozet}${ek}`.length <= 170 ? `${a.ozet}${ek}` : a.ozet,
  };
}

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
