/*
 * Paylaşım (link önizleme) görseli. X, WhatsApp, Facebook önizlemeyi adrese göre uzun süre
 * önbellekte tutar; görsel değişince dosyaya yeni numara ver ki yeni adres yeni görsel getirsin.
 * Üretmek için: scripts/og-gorseli.mjs
 */
export const PAYLASIM_GORSELI = {
  url: "/img/paylasim-2.jpg",
  width: 1200,
  height: 630,
  alt: "Pollangu: Dili ezberleme, çiçek gibi büyüt. Çiçek Yöntemi ile ücretsiz dil öğren, A1’den C1’e.",
};

/**
 * Her sayfanın openGraph'ında olması gerekenler. Next, alt sayfadaki openGraph'ı üsttekiyle birleştirmez,
 * yerine koyar: kendi openGraph'ını veren sayfa bunu da yaymalı (`{ ...ORTAK_OG, url, title }`).
 */
export const ORTAK_OG = {
  type: "website" as const,
  locale: "tr_TR",
  siteName: "Pollangu",
  images: [PAYLASIM_GORSELI],
};
