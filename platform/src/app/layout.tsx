import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { PAKETLER } from "@/lib/icerik/paketler";
import { belirtmeHali, dilListesi, hazirDiller } from "@/lib/tanitim/diller";
import { ORTAK_OG, PAYLASIM_GORSELI } from "./paylasim";
import Analitik from "./Analitik";
import "./globals.css";

/* Varsayılan başlık ve açıklama aranan kelimeleri içerir; dil sayısı ve adları yayındaki paketlerden. */
const DILLER = hazirDiller(PAKETLER).map((d) => d.ad);
const BASLIK = `Ücretsiz Dil Öğren: Çiçek Yöntemiyle ${DILLER.length} Dil · Pollangu`;
const ACIKLAMA = `${dilListesi([...DILLER.slice(0, -1), belirtmeHali(DILLER.at(-1) ?? "")])} ücretsiz öğren. Bir kalıp, sekiz cümle: ezberlemeden konuş.`;

/* Search Console doğrulama kodu Vercel ortam değişkeninden (yoksa etiket basılmaz). */
const GSC = process.env.NEXT_PUBLIC_GSC_DOGRULAMA?.trim();

export const metadata: Metadata = {
  metadataBase: new URL("https://pollangu.com"),
  title: { default: BASLIK, template: "%s · Pollangu" },
  description: ACIKLAMA,
  applicationName: "Pollangu",
  openGraph: {
    ...ORTAK_OG,
    url: "/",
    title: BASLIK,
    description: ACIKLAMA,
  },
  twitter: { card: "summary_large_image", images: [PAYLASIM_GORSELI] },
  ...(GSC ? { verification: { google: GSC } } : {}),
};

/** Analitik betiği (/_vercel/insights) yalnız Vercel'de var; yerelde ve CI'da eklenmez. */
const VERCELDE = process.env.VERCEL === "1";

export const viewport: Viewport = { themeColor: "#327585" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full">
      <body className="flex min-h-full flex-col">
        {children}
        {VERCELDE ? (
          <Suspense fallback={null}>
            <Analitik />
          </Suspense>
        ) : null}
      </body>
    </html>
  );
}
