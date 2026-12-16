import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { PAKETLER } from "@/lib/icerik/paketler";
import { hazirDiller } from "@/lib/tanitim/diller";
import { KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";
import { SITE } from "@/lib/tanitim/yapisalVeri";

/**
 * Aramada çıkması istenen sayfalar: tanıtım, dil sayfaları, kalıp listeleri ve gizlilik.
 * Tek tek kalıp sayfaları dil başına ayrı sitemap'te (/ingilizce/kaliplar/sitemap.xml; robots.txt listeler).
 * /app ve /giris dizine eklenmez (noindex), bu yüzden burada yoktur.
 * `lastModified`: sitenin derlendiği an ("use cache": istek anı değil; sayfalar her yayında yeniden üretilir).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");
  const simdi = new Date();
  return [
    { url: `${SITE}/`, lastModified: simdi, changeFrequency: "weekly", priority: 1 },
    ...hazirDiller(PAKETLER).map((d) => ({
      url: `${SITE}/${d.adres}`,
      lastModified: simdi,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...hazirDiller(PAKETLER)
      .filter((d) => KALIP_SAYFALI_DILLER.includes(d.kod))
      .map((d) => ({
        url: `${SITE}/${d.adres}/kaliplar`,
        lastModified: simdi,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    { url: `${SITE}/gizlilik`, lastModified: new Date("2026-12-13"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
