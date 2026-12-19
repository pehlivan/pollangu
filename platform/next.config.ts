import type { NextConfig } from "next";
import { DIL_ADRESLERI } from "./src/lib/tanitim/dilAdresleri";
import { KALIP_ADRESLERI, KALIP_SAYFALI_DILLER } from "./src/lib/tanitim/kalipAdresleri";
import ydsAdresleri from "./icerik/kalip-adresleri-yds.json";

/** Kaynakta değişen kalıpların eski adresleri yenisine (icerik/kalip-adresleri-tr-<dil>.json). */
const kalipYonlendirmeleri = KALIP_SAYFALI_DILLER.flatMap((kod) =>
  Object.entries(KALIP_ADRESLERI[kod]?.yonlendirmeler ?? {}).map(([eski, yeni]) => ({
    source: `/${DIL_ADRESLERI[kod]}/kaliplar/${eski}`,
    destination: `/${DIL_ADRESLERI[kod]}/kaliplar/${yeni}`,
    permanent: true,
  })),
);

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // firebase-admin dış modül bırakılınca Vercel çalışma zamanında bağımlılığı jose (yalnız ESM)
  // require() ile yüklenemiyor (ERR_REQUIRE_ESM). Paketi derlemeye dahil ederek bundan kaçınıyoruz.
  transpilePackages: ["firebase-admin"],
  partialPrefetching: true,
  // Eski statik sitenin adresleri (pollangu.com yeni siteye geçince).
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      ...kalipYonlendirmeleri,
      // YDS kalıplarının listesi /yds sayfasında.
      { source: "/yds/kaliplar", destination: "/yds#kaliplar", permanent: true },
      ...Object.entries(ydsAdresleri.yonlendirmeler as Record<string, string>).map(([eski, yeni]) => ({
        source: `/yds/kaliplar/${eski}`,
        destination: `/yds/kaliplar/${yeni}`,
        permanent: true,
      })),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
