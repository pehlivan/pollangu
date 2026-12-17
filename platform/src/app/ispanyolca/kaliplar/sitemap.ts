import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { kalipSitemap } from "../../_tanitim/KalipSayfalari";
import { SITE } from "@/lib/tanitim/yapisalVeri";

/** /ispanyolca/kaliplar/sitemap.xml: liste ve dizine eklenecek kalıp sayfaları. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");
  return kalipSitemap("es", SITE, new Date());
}
