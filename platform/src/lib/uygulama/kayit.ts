import { z } from "zod";
import type { Ilerleme } from "@/lib/ogrenme/ilerleme";

/**
 * Tarayıcıda saklanan uygulama durumu (misafir modu). Eski sitedeki `localStorage["pollangu"]`
 * ile birebir aynı biçimdedir; eski siteden gelen kullanıcının ilerlemesi kaybolmaz.
 */
export type Kayit = Ilerleme & {
  /** Öğrenilen (hedef) dil kodu. */
  lang: string;
  /** Ana dil kodu. */
  native?: string;
  guest?: 1;
  /** İlk çiçek tamamlandı (tohum akışı bitti). */
  seeded?: 1;
  profile?: { u: string; a?: string; j?: string };
  /** Son oynanan çiçek: seviye ve kalıp indeksi. */
  last?: { lv: number; k: number };
  mode?: Beceri;
  /** Doğru cevapta otomatik sesli okuma (false = kapalı). */
  auto?: boolean;
  placementScore?: number;
  placementAt?: string;
  /**
   * Bugün kazanılan XP (yalnız bu cihazda; buluta yazılmaz, Firestore kuralında yok).
   * `d` yerel tarih (YYYY-AA-GG); başka güne aitse bugün 0 sayılır.
   */
  bugun?: { d: string; xp: number };
};

export const BECERILER = ["reading", "listening", "writing", "speaking"] as const;
export type Beceri = (typeof BECERILER)[number];

export const DEPO_ANAHTARI = "pollangu";

export const bosKayit = (): Kayit => ({ xp: 0, lang: "en", done: {} });

/** Bilinmeyen alanları korur, yalnızca uygulamanın dayandığı alanları denetler. */
const KayitSema = z
  .object({
    xp: z.number().finite().nonnegative(),
    done: z.record(z.string(), z.union([z.literal(true), z.number()])),
  })
  .loose();

/** Ham veriyi (localStorage, yedek kodu) kayda çevirir; bozuksa `null`. */
export function kayitCoz(ham: unknown): Kayit | null {
  const s = KayitSema.safeParse(ham);
  if (!s.success) return null;
  const k = { ...bosKayit(), ...(s.data as Partial<Kayit>) } as Kayit;
  if (k.mode && !BECERILER.includes(k.mode)) delete k.mode;
  return k;
}

/** localStorage içeriğini okur; boş ya da bozuksa boş kayıt döner. */
export function kayitOku(metin: string | null): Kayit {
  if (!metin) return bosKayit();
  try {
    return kayitCoz(JSON.parse(metin)) ?? bosKayit();
  } catch {
    return bosKayit();
  }
}

/** UTF-8 güvenli base64 (eski sitedeki `btoa(unescape(encodeURIComponent(...)))` ile aynı çıktı). */
function base64Kodla(metin: string): string {
  let ikili = "";
  for (const b of new TextEncoder().encode(metin)) ikili += String.fromCharCode(b);
  return btoa(ikili);
}

function base64Coz(kod: string): string {
  const ikili = atob(kod);
  return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(ikili, (c) => c.charCodeAt(0)));
}

/** Misafir ilerlemesini başka cihaza taşımak için yedek kodu. */
export const yedekKodu = (kayit: Kayit): string => base64Kodla(JSON.stringify(kayit));

/** Yedek kodunu çözer; geçersizse `null`. */
export function yedektenYukle(kod: string): Kayit | null {
  try {
    return kayitCoz(JSON.parse(base64Coz(kod.trim())));
  } catch {
    return null;
  }
}
