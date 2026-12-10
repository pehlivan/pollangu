import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // firebase-admin dış modül bırakılınca Vercel çalışma zamanında bağımlılığı jose (yalnız ESM)
  // require() ile yüklenemiyor (ERR_REQUIRE_ESM). Paketi derlemeye dahil ederek bundan kaçınıyoruz.
  transpilePackages: ["firebase-admin"],
  partialPrefetching: true,
  // Eski statik sitenin adresleri (pollangu.com yeni siteye geçince).
  async redirects() {
    return [{ source: "/index.html", destination: "/", permanent: true }];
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
