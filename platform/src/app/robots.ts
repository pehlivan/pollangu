import type { MetadataRoute } from "next";
import { DIL_ADRESLERI } from "@/lib/tanitim/diller";
import { KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";
import { SITE } from "@/lib/tanitim/yapisalVeri";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    // Ana sitemap, dil başına kalıp sitemap'leri ve YDS (Search Console'da dil dil izlenir).
    sitemap: [
      `${SITE}/sitemap.xml`,
      ...KALIP_SAYFALI_DILLER.map((kod) => `${SITE}/${DIL_ADRESLERI[kod]}/kaliplar/sitemap.xml`),
      `${SITE}/yds/sitemap.xml`,
    ],
  };
}
