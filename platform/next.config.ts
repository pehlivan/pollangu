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
  // Firebase giriş yardımcısını kendi alan adımızdan sun: NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=pollangu.com
  // verilince Google girişi (özellikle Safari ve yönlendirmeli giriş) üçüncü taraf çerez engeline takılmaz.
  // Bunun için Google Cloud OAuth istemcisine https://pollangu.com/__/auth/handler eklenmelidir.
  async rewrites() {
    return [
      { source: "/__/auth/:yol*", destination: "https://pollangu-397ec.firebaseapp.com/__/auth/:yol*" },
      { source: "/__/firebase/:yol*", destination: "https://pollangu-397ec.firebaseapp.com/__/firebase/:yol*" },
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
