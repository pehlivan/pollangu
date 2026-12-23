import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PAKETLER } from "@/lib/icerik/paketler";
import { dilSayfasiMetni, ornekCicek, seviyeOzetleri } from "@/lib/tanitim/diller";
import { DIL_TANITIMI } from "@/lib/tanitim/dilTanitim";
import { KALIP_SAYFALI_DILLER } from "@/lib/tanitim/kalipAdresleri";
import { OneCikanKaliplar } from "./OneCikanKaliplar";
import { jsonLdMetni, kursVerisi } from "@/lib/tanitim/yapisalVeri";
import { SEVIYE_ACIKLAMA } from "@/lib/uygulama/seviyeAciklama";
import { Belir } from "./Belir";
import { DilMotifi, motifZemini } from "./DilMotifi";
import { AltBilgi, Baslik, Bayrak, Cimen, HAZIR_DILLER, UstBar } from "./Iskelet";
import { ORTAK_OG } from "../paylasim";
import { YaprakDugme } from "./YaprakDugme";
import "../tanitim.css";

const ASAMA_GORSEL = ["tohum", "filiz", "cicek", "agac", "orman"];

function dilVerisi(kod: string) {
  const dil = HAZIR_DILLER.find((d) => d.kod === kod);
  const paket = PAKETLER[`tr>${kod}`];
  if (!dil || !paket) notFound();
  return { dil, paket, metin: dilSayfasiMetni(dil, paket) };
}

/** Dil sayfasının başlığı, açıklaması, kanonik adresi ve paylaşım bilgisi. */
export function dilSayfasiMetadata(kod: string): Metadata {
  const { dil, metin } = dilVerisi(kod);
  const adres = `/${dil.adres}`;
  return {
    title: metin.baslik,
    description: metin.aciklama,
    alternates: { canonical: adres },
    openGraph: { ...ORTAK_OG, url: adres, title: `${metin.baslik} · Pollangu`, description: metin.aciklama },
  };
}

/** /ingilizce, /ispanyolca …: bir dilin tanıtım sayfası. Örnekler ve sayılar yalnız o dilin paketinden. */
export function DilSayfasi({ kod }: { kod: string }) {
  const { dil, paket, metin } = dilVerisi(kod);
  const seviyeler = seviyeOzetleri(paket);
  const cicek = ornekCicek(paket);
  const aciklamalar = SEVIYE_ACIKLAMA[kod] ?? [];
  const toplamCicek = seviyeler.reduce((t, s) => t + s.cicek, 0);
  const toplamCumle = seviyeler.reduce((t, s) => t + s.cumle, 0);
  const basla = `/app?dil=${kod}`;
  const hedef = { lang: kod, dir: cicek.yon };
  const tanitim = DIL_TANITIMI[kod];
  const kalipListesi = KALIP_SAYFALI_DILLER.includes(kod) ? `/${dil.adres}/kaliplar` : undefined;

  return (
    <div className="tanitim">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdMetni(kursVerisi({ ad: dil.ad, kod, adres: dil.adres, aciklama: metin.aciklama })),
        }}
      />
      <Belir />
      <UstBar
        baglantilar={[
          ["#ornek", "Örnek çiçek"],
          ...(tanitim ? ([["#dil", "Zor mu?"]] as [string, string][]) : []),
          ["#seviyeler", "Seviyeler"],
          ["#sss", "SSS"],
        ]}
        baslaAdres={basla}
      />
      <main>
        <section className="kahraman" style={motifZemini(kod)}>
          <DilMotifi kod={kod} />
          <div className="relative z-10 mx-auto max-w-4xl px-5 pt-28 pb-44 text-center md:pt-36 md:pb-52">
            <p className="rozet">
              <Bayrak dil={dil} /> Ücretsiz öğrenmeye başla
            </p>
            <h1 className="mt-5 font-marka text-[2.9rem] leading-[0.98] text-murekkep sm:text-7xl">{metin.h1}</h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-murekkep2">
              Ortada bir kalıp, etrafında sekiz yaprak. Çiçek Yöntemi ile {dil.ad} cümleleri ezberlemeden, kurarak
              öğrenirsin: önce dinle, sonra oku, yaz ve söyle.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <YaprakDugme href={basla}>Bu dille başla</YaprakDugme>
              <Link href="/giris" className="dugme-cizgi">
                Hesabım var
              </Link>
            </div>
            <p className="mt-6 font-marka text-base tracking-wide text-murekkep2">
              {seviyeler[0]?.cef} → {seviyeler.at(-1)?.cef} · {seviyeler.length} seviye ·{" "}
              {toplamCicek.toLocaleString("tr-TR")} çiçek · {toplamCumle.toLocaleString("tr-TR")} cümle
            </p>
          </div>
          <Image
            src="/img/cicek-maskot.svg"
            unoptimized
            alt=""
            width={320}
            height={320}
            className="kahraman-maskot"
            priority
          />
          <Cimen />
        </section>

        <section id="ornek" className="bolum-acik py-24">
          <div className="mx-auto max-w-4xl px-5">
            <Baslik
              ust="Örnek çiçek"
              baslik="Bir kalıp, sekiz cümle"
              alt={`${seviyeler[0]?.ad} seviyesinin ilk çiçeği. Ortadaki kalıba her yaprak yeni bir kelime ekler.`}
            />
            <div className="ornek-cicek mt-12" data-belir>
              <p className="ornek-gobek">
                <span {...hedef}>{cicek.kalip}</span>
                {cicek.kalipOkunus && <small>{cicek.kalipOkunus}</small>}
              </p>
              <ol className="ornek-yapraklar">
                {cicek.yapraklar.map((y) => (
                  <li key={y.cumle}>
                    <b {...hedef}>{y.cumle}</b>
                    {y.okunus && <small className="ornek-okunus">{y.okunus}</small>}
                    <span>{y.ceviri}</span>
                  </li>
                ))}
              </ol>
            </div>
            {kalipListesi && (
              <p className="mt-10 text-center">
                <Link href={kalipListesi} className="kalip-tumu">
                  Tüm {dil.ad} kalıpları ve örnek cümleleri →
                </Link>
              </p>
            )}
            <OneCikanKaliplar kod={kod} />
          </div>
        </section>

        {tanitim && (
          <section id="dil" className="bolum-krem py-24">
            <div className="mx-auto max-w-5xl px-5">
              <Baslik ust="Türkçe konuşanlar için" baslik={`${dil.ad} öğrenmek zor\u00a0mu?`} />
              <p className="mx-auto mt-6 max-w-3xl text-center text-lg text-teal-koyu" data-belir>
                {tanitim.giris}
              </p>
              <div className="mt-12 grid gap-5 md:grid-cols-2" data-belir>
                <div className="dil-kart">
                  <h3>Kolay gelenler</h3>
                  <ul>
                    {tanitim.kolay.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
                <div className="dil-kart zor">
                  <h3>Zorlayanlar</h3>
                  <ul>
                    {tanitim.zor.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              </div>
              {tanitim.sinavlar.length > 0 && (
                <p className="mx-auto mt-10 max-w-3xl text-center text-teal-koyu" data-belir>
                  <b>İlgili sınavlar:</b> {tanitim.sinavlar.join(" ")}
                </p>
              )}
            </div>
          </section>
        )}

        <section id="seviyeler" className="bolum-teal relative overflow-hidden py-24">
          <div className="mx-auto max-w-6xl px-5">
            <Baslik
              ust="Tohumdan ormana"
              baslik={`${seviyeler.length} seviye`}
              alt="Her seviye bir büyüme aşaması. Bir seviyenin %70'ini bitirdiğinde sıradaki açılır."
            />
            <ol className="yol mt-14">
              {seviyeler.map((s, i) => (
                <li key={s.ad} className="asama" data-belir style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
                  <div className="asama-gorsel">
                    <Image
                      src={`/img/seviye/${ASAMA_GORSEL[i] ?? "orman"}.svg`}
                      alt=""
                      width={96}
                      height={96}
                      unoptimized
                      className="seviye-resim"
                      style={{ "--g": `${i * -0.7}s` } as React.CSSProperties}
                    />
                  </div>
                  <div className="asama-govde">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-marka text-3xl text-teal">{s.ad}</h3>
                      <span className="cef">{s.cef}</span>
                    </div>
                    {aciklamalar[i] && <p className="mt-1 text-sm text-teal-koyu/75">{aciklamalar[i]}</p>}
                    <p className="mt-2 font-marka tracking-wide text-pembe">
                      {s.cicek} çiçek · {s.cumle} cümle
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="sss" className="bolum-acik py-24">
          <div className="mx-auto max-w-3xl px-5">
            <Baslik ust="Sık sorulanlar" baslik="Aklına takılanlar" />
            <div className="mt-12 space-y-3" data-belir>
              {metin.sss.map((x) => (
                <details key={x.s} className="sss">
                  <summary>{x.s}</summary>
                  <p>{x.c}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bolum-teal relative overflow-hidden pt-20 pb-44">
          <div className="relative z-10 mx-auto flex max-w-xl flex-col items-center gap-6 px-5 text-center">
            <h2 className="font-marka text-5xl leading-none text-murekkep sm:text-6xl">İlk çiçeğin seni bekliyor</h2>
            <YaprakDugme href={basla}>Bu dille başla</YaprakDugme>
            <p className="text-murekkep2">
              Başka bir dil mi?{" "}
              {HAZIR_DILLER.filter((d) => d.kod !== kod).map((d, i, l) => (
                <span key={d.kod}>
                  <Link href={`/${d.adres}`} className="underline-offset-4 hover:underline">
                    {d.ad}
                  </Link>
                  {i < l.length - 1 ? ", " : ""}
                </span>
              ))}
            </p>
          </div>
          <Cimen />
        </section>
      </main>
      <AltBilgi />
    </div>
  );
}
