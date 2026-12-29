import type { Metadata } from "next";
import { SAYFA_TARIHLERI, sayfaTarihi } from "@/lib/tanitim/sayfaTarihleri";
import Link from "next/link";
import { notFound } from "next/navigation";
import { turAdi, SIKLAR, type YdsNotu } from "@/lib/sinav/yds";
import {
  soruNumaralari,
  YDS_OZETI,
  YDS_SAYFALARI,
  ydsKomsulari,
  ydsSayfasiMetni,
  ydsTurGruplari,
  yildizsiz,
} from "@/lib/tanitim/yds";
import { jsonLdMetni, kalipSayfasiVerisi, SITE, yolIziVerisi } from "@/lib/tanitim/yapisalVeri";
import { Belir } from "./Belir";
import { AltBilgi, Baslik, Cimen, UstBar } from "./Iskelet";
import { Kahraman } from "./KalipSayfalari";
import { ORTAK_OG } from "../paylasim";
import toeflVerisi from "../../../icerik/toefl/parcalar.json";
import { YaprakDugme } from "./YaprakDugme";
import "../tanitim.css";

/*
 * Sınav sayfaları: ana sayfadaki "Sınavlara hazırlan" bandı, /sinavlar, /yds ve /yds/kaliplar/<slug>.
 * Metinlerin hepsi icerik/yds/ dosyalarından; sorular Pollangu'nun hazırladığı YDS tarzı sorulardır.
 */

const YDS_BASLA = "/app?mod=kovan-yds";
const sayi = (n: number) => n.toLocaleString("tr-TR");
const EN = { lang: "en" } as const;

type Sinav = {
  ad: string;
  tam?: string;
  href?: string;
  renk?: "bal" | "turkuaz";
  metin?: string;
  beceriler?: string[];
};

const TOEFL_PARCALARI = toeflVerisi.parcalar;
const TOEFL_FLOWER = TOEFL_PARCALARI.reduce((t, p) => t + p.flowers.length, 0);

/** Sınavlar: YDS (tanıtım sayfası var) ve TOEFL (uygulamada) hazır; IELTS yakında (bağlantı verilmez). */
const SINAVLAR: Sinav[] = [
  {
    ad: "YDS",
    tam: "ÖSYM · Yabancı Dil Sınavı",
    href: "/yds",
    renk: "bal",
    metin: `${YDS_OZETI.kalip} sınav kalıbı · ${YDS_OZETI.tur} soru türü · ${sayi(YDS_OZETI.soru)} soru · ${YDS_OZETI.kelime} kelime`,
    beceriler: ["Kelime", "Dil bilgisi", "Okuma"],
  },
  {
    ad: "TOEFL",
    tam: "TOEFL iBT tarzı çalışma",
    href: "/app?mod=kovan-toefl",
    renk: "turkuaz",
    metin: `${TOEFL_PARCALARI.length} Parça · ${TOEFL_FLOWER} Flower · akademik ve kampüs metinleri`,
    beceriler: ["Okuma", "Dinleme", "Konuşma", "Yazma"],
  },
  { ad: "IELTS" },
];

function SinavKartlari() {
  return (
    <ul className="sinav-kartlari mt-10" data-belir>
      {SINAVLAR.map((s) => (
        <li key={s.ad}>
          {s.href ? (
            <Link href={s.href} className={`sinav-kart sinav-${s.renk}`}>
              <span className="sinav-ust">
                <span className="sinav-ad">{s.ad}</span>
                <span className="sinav-hazir">Hazır</span>
              </span>
              <span className="sinav-tam">{s.tam}</span>
              <span className="sinav-metin">{s.metin}</span>
              <span className="sinav-beceriler">
                {s.beceriler?.map((b) => (
                  <span key={b}>{b}</span>
                ))}
              </span>
              <span className="sinav-git">Hazırlan →</span>
            </Link>
          ) : (
            <div className="sinav-kart yakinda" aria-disabled>
              <span className="sinav-ad">{s.ad}</span>
              <span className="sinav-rozet">Yakında</span>
              <span className="sinav-metin">Hazırlık sürüyor; açılınca burada olacak.</span>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Ana sayfada Diller'in altındaki bant. */
export function SinavBandi() {
  return (
    <section id="sinavlar" className="bolum-teal relative overflow-hidden pt-24 pb-40">
      <div className="relative z-10 mx-auto max-w-5xl px-5">
        <Baslik
          ust="Sınavlar"
          baslik="Sınavlara Pollangu ile hazırlan"
          alt="Aynı Çiçek Yöntemi, sınavın kalıplarıyla: önce kalıbı öğren, sonra sınav tarzı sorularla dene."
        />
        <SinavKartlari />
        <p className="mt-8 text-center">
          <Link href="/sinavlar" className="kalip-komsu">
            Tüm sınavlar →
          </Link>
        </p>
      </div>
      <Cimen />
    </section>
  );
}

function og(adres: string, baslik: string, aciklama: string): Metadata {
  return {
    title: baslik,
    description: aciklama,
    alternates: { canonical: adres },
    openGraph: { ...ORTAK_OG, url: adres, title: `${baslik} · Pollangu`, description: aciklama },
  };
}

const SINAVLAR_METNI = {
  baslik: "Sınavlara hazırlan: YDS, TOEFL ve IELTS",
  aciklama: `Pollangu ile sınavlara kalıplarla hazırlan. YDS: ${YDS_OZETI.kalip} sınav kalıbı, ${YDS_OZETI.tur} soru türü, ${sayi(YDS_OZETI.soru)} soru. TOEFL: ${TOEFL_PARCALARI.length} Parça, dört beceri. IELTS yakında. Ücretsiz.`,
};

export const sinavlarMetadata = (): Metadata => og("/sinavlar", SINAVLAR_METNI.baslik, SINAVLAR_METNI.aciklama);

/** /sinavlar: sınavların merkezi. */
export function SinavlarSayfasi() {
  const yolIzi: [string, string][] = [
    ["Pollangu", "/"],
    ["Sınavlar", "/sinavlar"],
  ];
  return (
    <div className="tanitim">
      <Belir />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdMetni({ "@context": "https://schema.org", ...yolIziVerisi(yolIzi) }) }}
      />
      <UstBar baglantilar={[["#yds", "YDS"]]} baslaAdres={YDS_BASLA} />
      <main>
        <Kahraman
          yolIzi={yolIzi}
          ust="Ücretsiz öğrenmeye başla"
          alt={
            <p className="mx-auto mt-6 max-w-2xl text-lg text-murekkep2">
              Sınavın kalıplarını Çiçek Yöntemi ile öğren: her kalıp sekiz cümle, ardından sınav tarzı sorular.
            </p>
          }
        >
          Sınavlara Pollangu ile hazırlan
        </Kahraman>
        <section className="bolum-acik py-20">
          <div className="mx-auto max-w-5xl px-5">
            <SinavKartlari />
            <div id="yds" className="mt-16 scroll-mt-24">
              <h2 className="font-marka text-4xl text-teal">YDS soru türleri ve kalıpları</h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ydsTurGruplari().map((g) => (
                  <li key={g.tur}>
                    <Link href={`/yds#${g.kimlik}`} className="yds-tur-baglanti">
                      <b>{g.ad}</b>
                      <span>
                        {g.numaralar && `Sorular ${g.numaralar} · `}
                        {g.sayfalar.length} kalıp
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-10 text-center">
                <YaprakDugme href="/yds">YDS&apos;ye hazırlan</YaprakDugme>
              </p>
            </div>
          </div>
        </section>
      </main>
      <AltBilgi />
    </div>
  );
}

const YDS_METNI = {
  baslik: "YDS hazırlık: kalıplar, örnek cümleler ve sorular",
  aciklama: `YDS'ye kalıplarla hazırlan: ${YDS_OZETI.kalip} sınav kalıbı, ${sayi(YDS_OZETI.cumle)} örnek cümle ve Türkçesi, ${sayi(YDS_OZETI.soru)} YDS tarzı soru, ${YDS_OZETI.kelime} kelime. Soru türüne göre çalış. Ücretsiz.`,
};

export const ydsMetadata = (): Metadata => og("/yds", YDS_METNI.baslik, YDS_METNI.aciklama);

const YDS_SSS = [
  {
    s: "Pollangu'da YDS hazırlığı ücretsiz mi?",
    c: `Evet. ${YDS_OZETI.kalip} kalıbın, cümlelerin ve soruların hepsi ücretsiz.`,
  },
  {
    s: "Sorular ÖSYM'nin çıkmış soruları mı?",
    c: "Hayır. Sorular Pollangu'nun hazırladığı, YDS soru türlerine göre yazılmış alıştırma sorularıdır.",
  },
  {
    s: "Nasıl çalışırım?",
    c: "Her kalıbın önce sekiz cümlesini öğrenirsin, sonra okur ve yazarsın; ardından üç soruluk Soru Turu gelir. Kelimeler Petek Defteri'nde toplanır.",
  },
];

/** /yds: YDS merkez sayfası, kalıplar soru türlerine göre. */
export function YdsSayfasi() {
  const gruplar = ydsTurGruplari();
  const yolIzi: [string, string][] = [
    ["Pollangu", "/"],
    ["Sınavlar", "/sinavlar"],
    ["YDS", "/yds"],
  ];
  return (
    <div className="tanitim">
      <Belir />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdMetni({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Course",
                name: "Ücretsiz YDS hazırlık",
                description: YDS_METNI.aciklama,
                url: `${SITE}/yds`,
                inLanguage: ["en", "tr"],
                teaches: "YDS İngilizce",
                isAccessibleForFree: true,
                provider: { "@type": "Organization", name: "Pollangu", url: `${SITE}/` },
                offers: { "@type": "Offer", price: 0, priceCurrency: "TRY", category: "Free" },
                hasCourseInstance: { "@type": "CourseInstance", courseMode: "online" },
              },
              yolIziVerisi(yolIzi),
            ],
          }),
        }}
      />
      <UstBar
        baglantilar={[
          ["#kaliplar", "Kalıplar"],
          ["#sss", "SSS"],
        ]}
        baslaAdres={YDS_BASLA}
      />
      <main>
        <Kahraman
          yolIzi={yolIzi}
          ust="Ücretsiz öğrenmeye başla"
          alt={
            <>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-murekkep2">
                YDS&apos;de sık çıkan yapıları kalıp kalıp öğren: kuralı, sekiz örnek cümle ve Türkçesi, ardından YDS
                tarzı sorular.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <YaprakDugme href={YDS_BASLA}>YDS&apos;ye başla</YaprakDugme>
                <a href="#kaliplar" className="dugme-cizgi">
                  Kalıplara göz at
                </a>
              </div>
              <p className="mt-6 font-marka text-base tracking-wide text-murekkep2">
                {YDS_OZETI.kalip} kalıp · {sayi(YDS_OZETI.cumle)} cümle · {sayi(YDS_OZETI.soru)} soru ·{" "}
                {YDS_OZETI.kelime} kelime
              </p>
            </>
          }
        >
          YDS&apos;ye kalıplarla hazırlan
        </Kahraman>

        <section id="kaliplar" className="bolum-acik py-20">
          <div className="mx-auto max-w-5xl px-5">
            <Baslik
              ust="Soru türüne göre"
              baslik={`${YDS_OZETI.kalip} YDS kalıbı`}
              alt="Her kalıp bir soru türüne hazırlar. Bir kalıba dokun: kuralı, örnek cümleleri ve bir soru."
            />
            <nav aria-label="Soru türleri" className="mt-8 flex flex-wrap justify-center gap-2">
              {gruplar.map((g) => (
                <a key={g.tur} href={`#${g.kimlik}`} className="kalip-baglanti">
                  {g.ad}
                </a>
              ))}
            </nav>
            <div className="mt-12 space-y-14">
              {gruplar.map((g) => (
                <div key={g.tur} id={g.kimlik} className="scroll-mt-24">
                  <h2 className="flex flex-wrap items-baseline gap-3 font-marka text-4xl text-teal">
                    {g.ad}
                    {g.numaralar && <span className="cef">Sorular {g.numaralar}</span>}
                  </h2>
                  <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                    {g.sayfalar.map((s) => (
                      <li key={s.no}>
                        <Link href={`/yds/kaliplar/${s.slug}`} className="yds-kalip-satir">
                          <b {...EN}>{s.kalip}</b>
                          <span>{s.konu}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="sss" className="bolum-teal relative overflow-hidden pt-20 pb-44">
          <div className="relative z-10 mx-auto max-w-3xl px-5">
            <Baslik ust="Sık sorulanlar" baslik="YDS hakkında" />
            <div className="mt-10 space-y-3">
              {YDS_SSS.map((x) => (
                <details key={x.s} className="sss">
                  <summary>{x.s}</summary>
                  <p>{x.c}</p>
                </details>
              ))}
            </div>
            <p className="mt-10 text-center">
              <YaprakDugme href={YDS_BASLA}>YDS&apos;ye başla</YaprakDugme>
            </p>
          </div>
          <Cimen />
        </section>
      </main>
      <AltBilgi />
    </div>
  );
}

function sayfaBul(slug: string) {
  const s = YDS_SAYFALARI.find((x) => x.slug === slug);
  if (!s) notFound();
  return { s, metin: ydsSayfasiMetni(s) };
}

export const ydsKalipParametreleri = () => YDS_SAYFALARI.map((s) => ({ kalip: s.slug }));

export async function ydsKalipMetadata(slug: string): Promise<Metadata> {
  const { s, metin } = sayfaBul(slug);
  return og(`/yds/kaliplar/${s.slug}`, metin.baslik, metin.aciklama);
}

/** /yds/sitemap.xml: merkez sayfa ve kalıplar. */
export function ydsSitemap() {
  const zaman = sayfaTarihi(SAYFA_TARIHLERI.yds);
  const s = (url: string, priority: number) => ({
    url: `${SITE}${url}`,
    lastModified: zaman,
    changeFrequency: "monthly" as const,
    priority,
  });
  return [s("/sinavlar", 0.7), s("/yds", 0.9), ...YDS_SAYFALARI.map((k) => s(`/yds/kaliplar/${k.slug}`, 0.7))];
}

/** "*due to* edattır" → İngilizce parçalar lang="en" ile. */
function NotMetni({ metin }: { metin: string }) {
  return (
    <>
      {metin.split("*").map((p, i) =>
        i % 2 ? (
          <em key={i} {...EN}>
            {p}
          </em>
        ) : (
          p
        ),
      )}
    </>
  );
}

function Kural({ n }: { n: YdsNotu }) {
  return (
    <div className="yds-kural" data-belir>
      <p className="text-lg">
        <NotMetni metin={n.kural} />
      </p>
      <p className="yds-yapi">
        <span>Yapı</span> <NotMetni metin={n.yapi} />
      </p>
      <h3 className="mt-5 font-marka text-2xl text-pembe">Dikkat</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {n.dikkat.map((d) => (
          <li key={d}>
            <NotMetni metin={d} />
          </li>
        ))}
      </ul>
      <h3 className="mt-5 font-marka text-2xl text-pembe">Sınavda</h3>
      <p className="mt-1">
        <NotMetni metin={n.sinavda} />
      </p>
    </div>
  );
}

/** /yds/kaliplar/<slug>: kural, 8 cümle, bir YDS tarzı soru, Petek Defteri kelimeleri, komşu kalıplar. */
export function YdsKalipSayfasi({ slug }: { slug: string }) {
  const { s, metin } = sayfaBul(slug);
  const komsu = ydsKomsulari(s.no);
  const adres = `/yds/kaliplar/${s.slug}`;
  const tur = turAdi(s.tur);
  const numara = soruNumaralari(s.tur);
  const yolIzi: [string, string][] = [
    ["Pollangu", "/"],
    ["Sınavlar", "/sinavlar"],
    ["YDS", "/yds"],
    [s.kalip, adres],
  ];
  return (
    <div className="tanitim">
      <Belir />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdMetni(
            kalipSayfasiVerisi({
              ad: "YDS",
              kod: "en",
              dilAdresi: "yds",
              adres,
              baslik: metin.baslik,
              aciklama: metin.aciklama,
              cefler: ["B2"],
              yolIzi,
            }),
          ),
        }}
      />
      <UstBar
        baglantilar={[
          ["#kural", "Kural"],
          ["#cumleler", "Örnekler"],
          ["#soru", "Soru"],
        ]}
        baslaAdres={YDS_BASLA}
      />
      <main>
        <Kahraman
          yolIzi={yolIzi}
          ust={
            <>
              {s.konu} · {tur}
              {numara && ` (sorular ${numara})`}
            </>
          }
          alt={
            <div className="mt-8 flex flex-col items-center gap-3">
              <YaprakDugme href={YDS_BASLA}>Bu kalıbı çalış</YaprakDugme>
            </div>
          }
        >
          YDS kalıbı: <span {...EN}>“{s.kalip}”</span>
        </Kahraman>

        {s.not && (
          <section id="kural" className="bolum-acik pt-20">
            <div className="mx-auto max-w-3xl px-5">
              <h2 className="font-marka text-4xl text-teal">Kalıbın kuralı</h2>
              <Kural n={s.not} />
            </div>
          </section>
        )}

        <section id="cumleler" className="bolum-acik py-20">
          <div className="mx-auto max-w-4xl px-5">
            <h2 className="font-marka text-4xl text-teal">Örnek cümleler</h2>
            <ol className="ornek-yapraklar mt-8">
              {s.cumleler.map((c) => (
                <li key={c.cumle}>
                  {c.karsi && (
                    <small className="ornek-okunus" {...EN}>
                      — {c.karsi}
                    </small>
                  )}
                  <b {...EN}>{c.cumle}</b>
                  <span>{c.ceviri}</span>
                  {c.alternatif && (
                    <small className="yds-alternatif">
                      Başka söyleyiş: <i {...EN}>{c.alternatif}</i>
                    </small>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {s.soru && (
          <section id="soru" className="bolum-acik pb-20">
            <div className="mx-auto max-w-3xl px-5">
              <h2 className="font-marka text-4xl text-teal">YDS tarzı soru</h2>
              <p className="mt-1 text-sm text-teal-koyu/70">{s.soru.tip} · Pollangu Soru Turu&apos;ndan</p>
              <div className="yds-soru mt-5">
                <p className="text-lg" {...EN}>
                  {s.soru.soru}
                </p>
                <ol className="mt-4 space-y-1">
                  {SIKLAR.map((k) => (
                    <li key={k}>
                      <b>{k})</b> <span {...EN}>{s.soru!.siklar[k]}</span>
                    </li>
                  ))}
                </ol>
                <details className="sss mt-5">
                  <summary>Cevabı göster</summary>
                  <p>
                    <b>{s.soru.dogru}</b> · {s.soru.aciklama}
                  </p>
                </details>
              </div>
              <p className="mt-6 text-center text-teal-koyu/80">
                Bu kalıbın öbür soruları ve {YDS_OZETI.soru} sorunun tamamı uygulamada.{" "}
                <Link href={YDS_BASLA} className="font-semibold text-teal underline underline-offset-4">
                  Soru Turu&apos;nu çöz
                </Link>
              </p>
            </div>
          </section>
        )}

        {s.kelimeler.length > 0 && (
          <section id="kelimeler" className="bolum-acik pb-20">
            <div className="mx-auto max-w-4xl px-5">
              <h2 className="font-marka text-4xl text-teal">Bu kalıbın kelimeleri</h2>
              <p className="mt-1 text-sm text-teal-koyu/70">Petek Defteri&apos;nden</p>
              <dl className="yds-kelimeler mt-6">
                {s.kelimeler.map((k) => (
                  <div key={k.id}>
                    <dt {...EN}>{k.en}</dt>
                    <dd>
                      {k.tr ?? (k.aciklama ? yildizsiz(k.aciklama) : "")}
                      {k.sozcuk && <small> · {k.sozcuk}</small>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}

        <section className="bolum-teal relative overflow-hidden pt-16 pb-40">
          <div className="relative z-10 mx-auto max-w-4xl px-5 text-murekkep">
            {komsu.konu.length > 0 && (
              <>
                <h2 className="font-marka text-3xl text-pembe">Aynı konudan: {s.konu}</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {komsu.konu.map((k) => (
                    <li key={k.no}>
                      <Link href={`/yds/kaliplar/${k.slug}`} className="kalip-baglanti" {...EN}>
                        {k.kalip}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <nav aria-label="Önceki ve sonraki kalıp" className="mt-10 flex flex-wrap justify-between gap-4">
              {komsu.onceki ? (
                <Link href={`/yds/kaliplar/${komsu.onceki.slug}`} className="kalip-komsu">
                  ← <span {...EN}>{komsu.onceki.kalip}</span>
                </Link>
              ) : (
                <span />
              )}
              {komsu.sonraki && (
                <Link href={`/yds/kaliplar/${komsu.sonraki.slug}`} className="kalip-komsu">
                  <span {...EN}>{komsu.sonraki.kalip}</span> →
                </Link>
              )}
            </nav>
            <p className="mt-10 text-center">
              <Link href="/yds#kaliplar" className="dugme-cizgi">
                Tüm YDS kalıpları
              </Link>
            </p>
          </div>
          <Cimen />
        </section>
      </main>
      <AltBilgi />
    </div>
  );
}
