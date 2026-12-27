/**
 * Geçen haftanın kazananları (pazartesi kutlaması). Saf ve testlidir.
 *
 * - İlk 3'e giren girişli kullanıcıya haftanın ilk açılışında bir kez kişisel tebrik kartı
 *   ("Pollangu ekibinden"): sırası, topladığı güneş ve lig büyüklüğü. Zirve/Podyum rozetleri ayrıca
 *   bugünkü gibi pazartesi denetiminde verilir; kart rozetten bağımsızdır.
 * - Lig sayfasında bütün hafta "Geçen haftanın kazananları": ilk 3'ün adı, avatarı ve XP'si.
 *   Gizli kullanıcılar zaten tabloya girmez.
 */
import { tx, yerel } from "@/lib/arayuz/dil";
import { haftaBasi, type HaftaSirasi } from "./lig";

/** Kutlama için en az oyuncu (tek kişilik ligde "birinci" kutlaması anlamsız). */
export const KUTLAMA_EN_AZ_OYUNCU = 3;

export type Podyum = { bas: number; sira: 1 | 2 | 3; xp: number; oyuncu: number };

/** Kullanıcı geçen hafta ilk 3'teyse kutlama bilgisi, değilse `null`. `lig` yeniden eskiye geçmiş haftalar. */
export function podyumKutlamasi(lig: HaftaSirasi[] | null | undefined, bugun: number): Podyum | null {
  const h = lig?.find((x) => x.bas === haftaBasi(bugun) - 7);
  if (!h?.sira || h.sira > 3 || h.oyuncu < KUTLAMA_EN_AZ_OYUNCU || !h.xp) return null;
  return { bas: h.bas, sira: h.sira as 1 | 2 | 3, xp: h.xp, oyuncu: h.oyuncu };
}

/** Kartın "görüldü" anahtarı: haftanın pazartesisi. */
export const podyumAnahtari = (bas: number) => `p:${bas}`;

export const MADALYA_SIMGE = ["🥇", "🥈", "🥉"] as const;

export function podyumMetni(p: Podyum): { baslik: string; metin: string; alt: string } {
  const xp = p.xp.toLocaleString(yerel());
  const baslik =
    p.sira === 1
      ? tx("Geçen haftanın birincisi sensin!")
      : p.sira === 2
        ? tx("Geçen hafta ikinci oldun!")
        : tx("Geçen hafta üçüncü oldun!");
  return {
    baslik,
    metin: tx(
      "Geçen hafta {xp} güneş topladın ve {oyuncu} kişilik ligde {sira}. sıraya yerleştin. Pollangu ekibi olarak emeğini gördük; seninle gurur duyuyoruz. 🌸",
      { xp, oyuncu: p.oyuncu, sira: p.sira },
    ),
    alt: tx("Bu hafta da zirvede görüşmek üzere!"),
  };
}
