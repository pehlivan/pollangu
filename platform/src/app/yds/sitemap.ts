import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { ydsSitemap } from "../_tanitim/YdsSayfalari";

/** /yds/sitemap.xml: /sinavlar, /yds ve YDS kalıp sayfaları. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("max");
  return ydsSitemap(new Date());
}
