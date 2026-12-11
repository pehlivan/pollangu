import type { Metadata, Viewport } from "next";
import "./globals.css";

/*
 * Paylaşım (link önizleme) görseli. X, WhatsApp, Facebook önizlemeyi adrese göre uzun süre
 * önbellekte tutar; görsel değişince dosyaya yeni numara ver ki yeni adres yeni görsel getirsin.
 * Üretmek için: scripts/og-gorseli.mjs
 */
const PAYLASIM_GORSELI = {
  url: "/img/paylasim-2.jpg",
  width: 1200,
  height: 630,
  alt: "Pollangu: Dili ezberleme, çiçek gibi büyüt. Çiçek Yöntemi ile ücretsiz İngilizce, A1’den C1’e.",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://pollangu.com"),
  title: { default: "Pollangu — Çiçek Yöntemiyle dil öğren", template: "%s · Pollangu" },
  description:
    "Bir cümle kalıbı, sekiz yeni kullanım. Çiçek Yöntemi ile dili ezberlemeden, kullanarak öğren. Ücretsiz.",
  applicationName: "Pollangu",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Pollangu",
    url: "/",
    title: "Pollangu — Çiçek Yöntemiyle dil öğren",
    description: "Bir cümle kalıbı, sekiz yeni kullanım. Dili ezberlemeden, kullanarak öğren. Ücretsiz.",
    images: [PAYLASIM_GORSELI],
  },
  twitter: { card: "summary_large_image", images: [PAYLASIM_GORSELI] },
};

export const viewport: Viewport = { themeColor: "#327585" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
