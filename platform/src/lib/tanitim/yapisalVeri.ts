/** Arama motorları için yapısal veri (schema.org, JSON-LD). */

export const SITE = "https://pollangu.com";

const ORGANIZASYON = {
  "@type": "Organization",
  "@id": `${SITE}/#organizasyon`,
  name: "Pollangu",
  url: `${SITE}/`,
  logo: `${SITE}/img/simge-512.png`,
};

/** Ana sayfa: site ve kurum. (`sameAs` sosyal hesaplar belli olunca eklenecek.) */
export function anaSayfaVerisi() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE}/#site`,
        name: "Pollangu",
        url: `${SITE}/`,
        inLanguage: "tr",
        publisher: { "@id": ORGANIZASYON["@id"] },
      },
      ORGANIZASYON,
    ],
  };
}

/** Dil sayfası: ücretsiz, çevrim içi kurs. */
export function kursVerisi(k: { ad: string; kod: string; adres: string; aciklama: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `Ücretsiz ${k.ad} kursu`,
    description: k.aciklama,
    url: `${SITE}/${k.adres}`,
    inLanguage: k.kod,
    teaches: k.ad,
    educationalLevel: "A1–C1",
    isAccessibleForFree: true,
    provider: ORGANIZASYON,
    offers: { "@type": "Offer", price: 0, priceCurrency: "TRY", category: "Free" },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
  };
}

/** `<script type="application/ld+json">` içeriği; `<` kaçırılır (XSS'e karşı). */
export const jsonLdMetni = (veri: unknown): string => JSON.stringify(veri).replace(/</g, "\\u003c");
