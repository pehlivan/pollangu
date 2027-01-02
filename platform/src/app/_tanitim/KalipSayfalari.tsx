import type { Metadata } from "next";
import { SAYFA_TARIHLERI, sayfaTarihi } from "@/lib/tanitim/sayfaTarihleri";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PAKETLER } from "@/lib/icerik/paketler";
import { KALIP_ADRESLERI, KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";
import {
  kalipKomsulari,
  kalipListesi,
  kalipListesiMetni,
  kalipSayfalari,
  kalipSayfasiMetni,
  type KalipSayfasi,
} from "@/lib/tanitim/kaliplar";
import { jsonLdMetni, kalipSayfasiVerisi, yolIziVerisi } from "@/lib/tanitim/yapisalVeri";
import { AltBilgi, Bayrak, Cimen, HAZIR_DILLER, UstBar } from "./Iskelet";
import { ORTAK_OG } from "../paylasim";
import { YaprakDugme } from "./YaprakDugme";
import { Vurgulu } from "./OneCikanKaliplar";
import {
  kalipAciklamasi,
  zenginMi,
  zenginSayfaMetni,
  type KalipAciklamasi,
  type ZenginAciklama,
} from "@/lib/tanitim/kalipAciklamalari";
import "../tanitim.css";

/* /ingilizce/kaliplar (liste) ve /ingilizce/kaliplar/i-am (kalıp): metinlerin hepsi paketten. */

const SAGDAN_SOLA = new Set(["ar"]);

function kalipVerisi(kod: string) {
  const dil = HAZIR_DILLER.find((d) => d.kod === kod);
  const paket = PAKETLER[`tr>${kod}`];
  const adresler = KALIP_ADRESLERI[kod];
  if (!dil || !paket || !adresler || !KALIP_SAYFALI_DILLER.includes(kod)) notFound();
  const sayfalar = kalipSayfalari(paket, adresler);
  const listeAdresi = `/${dil.adres}/kaliplar`;
  const hedef = { lang: kod, dir: SAGDAN_SOLA.has(kod) ? ("rtl" as const) : ("ltr" as const) };
  return { dil, paket, sayfalar, listeAdresi, hedef };
}

function sayfaBul(kod: string, slug: string) {
  const v = kalipVerisi(kod);
  const sayfa = v.sayfalar.find((s) => s.slug === slug);
  if (!sayfa) notFound();
  const metin = kalipSayfasiMetni(v.dil, sayfa);
  const aciklama = kalipAciklamasi(kod, sayfa.anahtar);
  const zengin = zenginMi(aciklama) ? zenginSayfaMetni(sayfa.kalip, aciklama, metin.cumleSayisi) : undefined;
  return { ...v, sayfa, metin, aciklama, zengin };
}

/** Derlemede üretilecek kalıp adresleri. */
export function kalipParametreleri(kod: string): { kalip: string }[] {
  return kalipVerisi(kod).sayfalar.map((s) => ({ kalip: s.slug }));
}

/** Kalıp sayfasının lastmod'u: şablon/içerik günü ile zengin metnin (varsa kendi `tarih`i) geç olanı. */
function kalipSonDegisim(a: KalipAciklamasi | undefined, zaman?: Date, zenginZaman?: Date): Date | undefined {
  if (!zenginMi(a)) return zaman;
  const z = sayfaTarihi(a.tarih) ?? zenginZaman;
  if (!z || !zaman) return z ?? zaman;
  return z > zaman ? z : zaman;
}

/** Dil başına kalıp sitemap'i (/ingilizce/kaliplar/sitemap.xml); robots.txt hepsini listeler. */
export function kalipSitemap(kod: string, site: string) {
  const { sayfalar, listeAdresi, dil } = kalipVerisi(kod);
  const zaman = sayfaTarihi(SAYFA_TARIHLERI.kalipSayfalari[kod]);
  const zenginZaman = sayfaTarihi(SAYFA_TARIHLERI.kalipZengin[kod]) ?? zaman;
  return [
    { url: `${site}${listeAdresi}`, lastModified: zaman, changeFrequency: "monthly" as const, priority: 0.7 },
    ...sayfalar
      .filter((s) => kalipSayfasiMetni(dil, s).dizinle)
      .map((s) => ({
        url: `${site}${listeAdresi}/${s.slug}`,
        lastModified: kalipSonDegisim(kalipAciklamasi(kod, s.anahtar), zaman, zenginZaman),
        changeFrequency: "monthly" as const,
        priority: 0.6,
      })),
  ];
}

export function kalipListesiMetadata(kod: string): Metadata {
  const { dil, sayfalar, listeAdresi } = kalipVerisi(kod);
  const m = kalipListesiMetni(dil.ad, sayfalar.length);
  return {
    title: m.baslik,
    description: m.aciklama,
    alternates: { canonical: listeAdresi },
    openGraph: { ...ORTAK_OG, url: listeAdresi, title: `${m.baslik} · Pollangu`, description: m.aciklama },
  };
}

export async function kalipSayfasiMetadata(kod: string, slug: string): Promise<Metadata> {
  const { metin, listeAdresi, sayfa, zengin } = sayfaBul(kod, slug);
  const adres = `${listeAdresi}/${sayfa.slug}`;
  const aciklama = zengin?.aciklama ?? metin.aciklama;
  return {
    title: zengin ? { absolute: zengin.baslik } : metin.baslik,
    description: aciklama,
    alternates: { canonical: adres },
    robots: metin.dizinle ? undefined : { index: false, follow: true },
    openGraph: {
      ...ORTAK_OG,
      url: adres,
      title: zengin?.baslik ?? `${metin.baslik} · Pollangu`,
      description: aciklama,
    },
  };
}

export function YolIzi({ adimlar }: { adimlar: [string, string][] }) {
  return (
    <nav aria-label="Yol izi" className="kalip-yolizi">
      <ol>
        {adimlar.map(([ad, href], i) => (
          <li key={href}>
            {i < adimlar.length - 1 ? <Link href={href}>{ad}</Link> : <span aria-current="page">{ad}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Kahraman({
  yolIzi,
  ust,
  children,
  alt,
}: {
  yolIzi: [string, string][];
  ust: React.ReactNode;
  children: React.ReactNode;
  alt?: React.ReactNode;
}) {
  return (
    <section className="kahraman">
      <div className="relative z-10 mx-auto max-w-4xl px-5 pt-28 pb-36 text-center md:pt-32 md:pb-44">
        <YolIzi adimlar={yolIzi} />
        <p className="rozet mt-5">{ust}</p>
        <h1 className="mt-5 font-marka text-[2.4rem] leading-[1.02] text-murekkep sm:text-6xl">{children}</h1>
        {alt}
      </div>
      <Cimen />
    </section>
  );
}

/** /ingilizce/kaliplar: seviye → bölüm → kalıp bağlantıları. */
export function KalipListesiSayfasi({ kod }: { kod: string }) {
  const { dil, paket, sayfalar, listeAdresi, hedef } = kalipVerisi(kod);
  const liste = kalipListesi(paket, sayfalar);
  const yolIzi: [string, string][] = [
    ["Pollangu", "/"],
    [dil.ad, `/${dil.adres}`],
    ["Kalıplar", listeAdresi],
  ];
  return (
    <div className="tanitim">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdMetni({ "@context": "https://schema.org", ...yolIziVerisi(yolIzi) }) }}
      />
      <UstBar baglantilar={liste.map((s, i) => [`#seviye-${i + 1}`, s.ad])} baslaAdres={`/app?dil=${kod}`} />
      <main>
        <Kahraman
          yolIzi={yolIzi}
          ust={
            <>
              <Bayrak dil={dil} /> {sayfalar.length.toLocaleString("tr-TR")} kalıp · {liste.length} seviye
            </>
          }
          alt={
            <p className="mx-auto mt-6 max-w-2xl text-lg text-murekkep2">
              Her kalıp bir çiçeğin ortası: sekiz örnek cümle ve Türkçesiyle. Bir kalıba dokun, cümlelerini gör.
            </p>
          }
        >
          {dil.ad} kalıpları
        </Kahraman>
        <section className="bolum-acik py-20">
          <div className="mx-auto max-w-5xl space-y-14 px-5">
            {liste.map((sv, i) => (
              <div key={sv.ad} id={`seviye-${i + 1}`} className="scroll-mt-24">
                <h2 className="flex items-baseline gap-3 font-marka text-4xl text-teal">
                  {sv.ad} <span className="cef">{sv.cef}</span>
                </h2>
                <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {sv.bolumler.map((b, bi) => (
                    <div key={`${b.ad}-${bi}`}>
                      <h3 className="font-marka text-xl text-pembe">{b.ad}</h3>
                      <ul className="mt-2 space-y-1">
                        {b.kaliplar.map((k, ki) => (
                          <li key={`${k.slug}-${ki}`}>
                            <Link href={`${listeAdresi}/${k.slug}`} className="kalip-baglanti" {...hedef}>
                              {k.kalip}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <AltBilgi />
    </div>
  );
}

function KalipBaglantisi({ k, href, hedef }: { k: { kalip: string }; href: string; hedef: object }) {
  return (
    <Link href={href} className="kalip-baglanti" {...hedef}>
      {k.kalip}
    </Link>
  );
}

/** /ingilizce/kaliplar/i-am: kalıp, örnek cümleler, Türkçesi, okunuş; komşu kalıplar. */
export function KalipSayfasiGorunumu({ kod, slug }: { kod: string; slug: string }) {
  const { dil, paket, sayfalar, listeAdresi, hedef, sayfa, metin, aciklama, zengin } = sayfaBul(kod, slug);
  const komsu = kalipKomsulari(paket, sayfalar, sayfa.slug);
  const adres = `${listeAdresi}/${sayfa.slug}`;
  const yolIzi: [string, string][] = [
    ["Pollangu", "/"],
    [dil.ad, `/${dil.adres}`],
    ["Kalıplar", listeAdresi],
    [sayfa.kalip, adres],
  ];
  const basla = `/app?dil=${kod}`;
  const cefler = [...new Set(sayfa.cicekler.map((c) => c.cef))];
  const farkSlug = aciklama && sayfalar.find((s) => s.anahtar === aciklama.fark.kalip)?.slug;
  const farkAdresi = farkSlug ? `${listeAdresi}/${farkSlug}` : undefined;
  return (
    <div className="tanitim">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdMetni(
            kalipSayfasiVerisi({
              ad: dil.ad,
              kod,
              dilAdresi: dil.adres,
              adres,
              baslik: zengin?.baslik.replace(/ \| Pollangu$/, "") ?? metin.baslik,
              aciklama: zengin?.aciklama ?? metin.aciklama,
              cefler,
              yolIzi,
            }),
          ),
        }}
      />
      <UstBar
        baglantilar={[
          ...(aciklama
            ? ([["#kullanim", zenginMi(aciklama) ? "Ne demek?" : "Nasıl kullanılır"]] as [string, string][])
            : []),
          ["#cumleler", "Örnek cümleler"],
          ...(zenginMi(aciklama) ? ([["#sen-dene", "Sen dene"]] as [string, string][]) : []),
        ]}
        baslaAdres={basla}
      />
      <main>
        <Kahraman
          yolIzi={yolIzi}
          ust={
            <>
              <Bayrak dil={dil} /> {metin.seviyeler} · {metin.cumleSayisi} örnek cümle
            </>
          }
          alt={
            <div className="mt-8 flex flex-col items-center gap-3">
              {sayfa.kalipOkunus && <p className="text-lg text-murekkep2">Okunuşu: {sayfa.kalipOkunus}</p>}
              <YaprakDugme href={basla}>Bu çiçekle başla</YaprakDugme>
            </div>
          }
        >
          {dil.ad} <span {...hedef}>“{sayfa.kalip}”</span> kalıbı
        </Kahraman>

        {zenginMi(aciklama) ? (
          <ZenginAciklamaBolumu a={aciklama} kod={kod} kalip={sayfa.kalip} hedef={hedef} farkAdresi={farkAdresi} />
        ) : (
          aciklama && (
            <EskiAciklamaBolumu a={aciklama} kod={kod} kalip={sayfa.kalip} hedef={hedef} farkAdresi={farkAdresi} />
          )
        )}

        <section id="cumleler" className="bolum-acik py-20">
          <div className="mx-auto max-w-4xl space-y-14 px-5">
            {sayfa.cicekler.map((c) => (
              <Cicek
                key={`${c.seviye}-${c.sira}`}
                c={c}
                sayfa={sayfa}
                hedef={hedef}
                coklu={sayfa.cicekler.length > 1}
              />
            ))}
          </div>
        </section>

        {zenginMi(aciklama) && <SenDene a={aciklama} kod={kod} kalip={sayfa.kalip} hedef={hedef} />}

        <section className="bolum-teal relative overflow-hidden pt-16 pb-40">
          <div className="relative z-10 mx-auto max-w-4xl px-5 text-murekkep">
            {komsu.bolum.length > 0 && (
              <>
                <h2 className="font-marka text-3xl text-pembe">Aynı bölümden: {sayfa.cicekler[0]!.bolum}</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {komsu.bolum.map((k) => (
                    <li key={k.slug}>
                      <KalipBaglantisi k={k} href={`${listeAdresi}/${k.slug}`} hedef={hedef} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            <nav aria-label="Önceki ve sonraki kalıp" className="mt-10 flex flex-wrap justify-between gap-4">
              {komsu.onceki ? (
                <Link href={`${listeAdresi}/${komsu.onceki.slug}`} className="kalip-komsu">
                  ← <span {...hedef}>{komsu.onceki.kalip}</span>
                </Link>
              ) : (
                <span />
              )}
              {komsu.sonraki && (
                <Link href={`${listeAdresi}/${komsu.sonraki.slug}`} className="kalip-komsu">
                  <span {...hedef}>{komsu.sonraki.kalip}</span> →
                </Link>
              )}
            </nav>
            <p className="mt-10 text-center">
              <Link href={listeAdresi} className="dugme-cizgi">
                Tüm {dil.ad} kalıpları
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

function Cicek({
  c,
  sayfa,
  hedef,
  coklu,
}: {
  c: KalipSayfasi["cicekler"][number];
  sayfa: KalipSayfasi;
  hedef: { lang: string; dir: "rtl" | "ltr" };
  coklu: boolean;
}) {
  return (
    <div>
      <h2 className="flex flex-wrap items-baseline gap-3 font-marka text-3xl text-teal">
        {coklu ? `${c.seviyeAd} seviyesinde` : "Örnek cümleler"} <span className="cef">{c.cef}</span>
        <span className="text-xl text-pembe">{c.bolum}</span>
      </h2>
      <div className="ornek-cicek mt-8">
        <p className={`ornek-gobek${sayfa.kalip.length > 24 ? " uzun" : ""}`}>
          <span {...hedef}>{sayfa.kalip}</span>
          {sayfa.kalipOkunus && <small>{sayfa.kalipOkunus}</small>}
        </p>
        <ol className="ornek-yapraklar">
          {c.cumleler.map((y) => (
            <li key={y.cumle}>
              <b {...hedef}>{y.cumle}</b>
              {y.okunus && <small className="ornek-okunus">{y.okunus}</small>}
              <span>{y.ceviri}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

type Hedef = { lang: string; dir: "rtl" | "ltr" };
type BolumOzellik<A> = { a: A; kod: string; kalip: string; hedef: Hedef; farkAdresi?: string };

/** Pilot öncesi düzen: anlam, kullanım, hata, fark (dört kart). */
function EskiAciklamaBolumu({ a, kod, kalip, hedef, farkAdresi }: BolumOzellik<KalipAciklamasi>) {
  return (
    <section id="kullanim" className="bolum-krem py-20">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="text-center font-marka text-4xl text-teal">
          <span {...hedef}>“{kalip}”</span> nasıl kullanılır?
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="dil-kart kalip-kart">
            <h3>Ne anlama gelir?</h3>
            <p>
              <Vurgulu metin={a.anlam} kod={kod} />
            </p>
          </div>
          <div className="dil-kart kalip-kart">
            <h3>Ne zaman kullanılır?</h3>
            <p>
              <Vurgulu metin={a.kullanim} kod={kod} />
            </p>
          </div>
          <div className="dil-kart zor kalip-kart">
            <h3>Türklerin sık yaptığı hata</h3>
            <p>
              <Vurgulu metin={a.hata} kod={kod} />
            </p>
          </div>
          <div className="dil-kart kalip-kart">
            <h3>
              Farkı:{" "}
              {farkAdresi ? (
                <Link href={farkAdresi} {...hedef}>
                  {a.fark.kalip}
                </Link>
              ) : (
                <span {...hedef}>{a.fark.kalip}</span>
              )}
            </h3>
            <p>
              <Vurgulu metin={a.fark.metin} kod={kod} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function FarkBasligi({ a, hedef, farkAdresi }: { a: KalipAciklamasi; hedef: Hedef; farkAdresi?: string }) {
  return farkAdresi ? (
    <Link href={farkAdresi} {...hedef}>
      {a.fark.kalip}
    </Link>
  ) : (
    <span {...hedef}>{a.fark.kalip}</span>
  );
}

/** Zengin düzen: Ne demek? · Nasıl kurulur? · Ne zaman kullanılır? · Sık yapılan hata · Benzer kalıptan farkı. */
function ZenginAciklamaBolumu({ a, kod, kalip, hedef, farkAdresi }: BolumOzellik<ZenginAciklama>) {
  return (
    <section id="kullanim" className="bolum-krem py-20">
      <div className="mx-auto max-w-5xl px-5">
        <h2 className="text-center font-marka text-4xl text-teal">
          <span {...hedef}>{kalip}</span> ne demek?
        </h2>
        <p className="kalip-anlam mx-auto mt-6 max-w-3xl text-center text-xl text-murekkep">
          <Vurgulu metin={a.anlam} kod={kod} />
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="dil-kart kalip-kart">
            <h3>Nasıl kurulur?</h3>
            <p className="kalip-formul">
              <Vurgulu metin={a.formul} kod={kod} />
            </p>
            <p>
              <Vurgulu metin={a.kullanim} kod={kod} />
            </p>
          </div>
          <div className="dil-kart kalip-kart">
            <h3>Ne zaman kullanılır?</h3>
            <p>
              <Vurgulu metin={a.zaman} kod={kod} />
            </p>
          </div>
          <div className="dil-kart zor kalip-kart">
            <h3>Sık yapılan hata</h3>
            <p>
              <Vurgulu metin={a.hata} kod={kod} />
            </p>
          </div>
          <div className="dil-kart kalip-kart">
            <h3>
              Benzer kalıptan farkı: <FarkBasligi a={a} hedef={hedef} farkAdresi={farkAdresi} />
            </h3>
            <p>
              <Vurgulu metin={a.fark.metin} kod={kod} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Sen dene": üç Türkçe cümle, İngilizcesi `<details>` ile açılır (JavaScript'siz, sunucu HTML'inde). */
function SenDene({ a, kalip, hedef }: Omit<BolumOzellik<ZenginAciklama>, "farkAdresi">) {
  return (
    <section id="sen-dene" className="bolum-krem py-20">
      <div className="mx-auto max-w-3xl px-5">
        <h2 className="text-center font-marka text-4xl text-teal">Sen dene</h2>
        <p className="mt-4 text-center text-lg text-murekkep2">
          Bu cümleleri <span {...hedef}>“{kalip}”</span> ile İngilizceye çevir, sonra cevaba bak.
        </p>
        <ol className="kalip-alistirma mt-8 space-y-4">
          {a.alistirma.map((s, i) => (
            <li key={s.en} className="dil-kart kalip-kart">
              <p className="font-semibold">
                {i + 1}. {s.tr}
              </p>
              <details>
                <summary>Cevabı göster</summary>
                <p {...hedef}>{s.en}</p>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
