/**
 * Sitemap'teki `lastmod` tarihleri: sayfanın içeriği (metin, kalıplar, sorular) en son ne zaman değişti.
 * Derleme anı yazılmaz; her yayında "bugün değişti" demek Google'ın tarihlere güvenini kırar.
 * Bir bölümün görünen içeriğini değiştirince buradaki tarihini de o güne çek (YYYY-AA-GG).
 */
export const SAYFA_TARIHLERI = {
  /** Tanıtım ana sayfası (`app/page.tsx`). */
  anaSayfa: "2026-12-29",
  /** 7 dil sayfası (/ingilizce …; `diller.ts`, `DilSayfasi.tsx`). */
  dilSayfalari: "2026-12-30",
  /** Kalıp listeleri ve kalıp sayfaları, dil başına (içerik aktarımı ya da sayfa şablonu). */
  kalipSayfalari: { en: "2026-12-30", es: "2026-12-30" } as Record<string, string>,
  /** Zengin kalıp sayfaları (formül, ne zaman, alıştırma; `kalipAciklamalari.ts` `zenginMi`), dil başına. */
  kalipZengin: { en: "2026-12-27" } as Record<string, string>,
  /** /sinavlar, /yds ve YDS kalıp sayfaları (`icerik/yds/`, `YdsSayfalari.tsx`). */
  yds: "2026-12-29",
  /** /gizlilik. */
  gizlilik: "2026-12-27",
} as const;

/** "2026-12-19" → Date; kalıp sayfası olmayan dil için `undefined` (lastmod yazılmaz). */
export function sayfaTarihi(gun: string | undefined): Date | undefined {
  return gun ? new Date(`${gun}T00:00:00Z`) : undefined;
}
