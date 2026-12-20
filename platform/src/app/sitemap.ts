import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { PAKETLER } from "@/lib/icerik/paketler";
import { hazirDiller } from "@/lib/tanitim/diller";
import { KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";
import { SAYFA_TARIHLERI, sayfaTarihi } from "@/lib/tanitim/sayfaTarihleri";
import { SITE } from "@/lib/tanitim/yapisalVeri";

/**
 * Aramada çıkması istenen sayfalar: tanıtım, dil sayfaları, kalıp listeleri ve gizlilik.
 * Tek tek kalıp sayfaları dil başına ayrı sitemap'te (/ingilizce/kaliplar/sitemap.xml; robots.txt listeler).
 * /app ve /giris dizine eklenmez (noindex), bu yüzden burada yoktur.
 * `lastModified`: içeriğin gerçekten değiştiği gün (`lib/tanitim/sayfaTarihleri.ts`), derleme anı değil.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");
  return [
    { url: `${SITE}/`, lastModified: sayfaTarihi(SAYFA_TARIHLERI.anaSayfa), changeFrequency: "weekly", priority: 1 },
    ...hazirDiller(PAKETLER).map((d) => ({
      url: `${SITE}/${d.adres}`,
      lastModified: sayfaTarihi(SAYFA_TARIHLERI.dilSayfalari),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...hazirDiller(PAKETLER)
      .filter((d) => KALIP_SAYFALI_DILLER.includes(d.kod))
      .map((d) => ({
        url: `${SITE}/${d.adres}/kaliplar`,
        lastModified: sayfaTarihi(SAYFA_TARIHLERI.kalipSayfalari[d.kod]),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    {
      url: `${SITE}/gizlilik`,
      lastModified: sayfaTarihi(SAYFA_TARIHLERI.gizlilik),
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
}
