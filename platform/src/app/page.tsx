import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { dilListesi } from "@/lib/tanitim/diller";
import { anaSayfaVerisi, jsonLdMetni } from "@/lib/tanitim/yapisalVeri";
import { Belir } from "./_tanitim/Belir";
import { AltBilgi, Baslik, Bayrak, Cimen, HAZIR_DILLER, UstBar } from "./_tanitim/Iskelet";
import { CicekDemo, type Yaprak } from "./_tanitim/CicekDemo";
import { MiniOyun } from "./_tanitim/MiniOyun";
import { SinavBandi } from "./_tanitim/YdsSayfalari";
import { PlayDugmesi } from "./_tanitim/PlayDugmesi";
import { YaprakDugme } from "./_tanitim/YaprakDugme";
import { OneCikanKaliplar } from "./_tanitim/OneCikanKaliplar";
import "./tanitim.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/* Örnekler içerikten birebir alınmıştır (Tohum seviyesi). */
const KAHRAMAN_KALIP = "I";
const KAHRAMAN_YAPRAKLAR: Yaprak[] = [
  { kelime: "know", ceviri: "Biliyorum" },
  { kelime: "want", ceviri: "İstiyorum" },
  { kelime: "speak English", ceviri: "İngilizce konuşuyorum" },
  { kelime: "like music", ceviri: "Müziği seviyorum" },
  { kelime: "read books", ceviri: "Kitap okurum" },
  { kelime: "write emails", ceviri: "E-posta yazarım" },
  { kelime: "eat breakfast", ceviri: "Kahvaltı yaparım" },
  { kelime: "drink water", ceviri: "Su içerim" },
];
const OYUN_KALIP = "I will";
const OYUN_YAPRAKLAR: Yaprak[] = [
  { kelime: "go", ceviri: "Gideceğim" },
  { kelime: "drink water", ceviri: "Su içeceğim" },
  { kelime: "start", ceviri: "Başlayacağım" },
  { kelime: "finish", ceviri: "Bitireceğim" },
  { kelime: "send a message", ceviri: "Bir mesaj göndereceğim" },
  { kelime: "call you", ceviri: "Seni arayacağım" },
  { kelime: "help you", ceviri: "Sana yardım edeceğim" },
  { kelime: "come tomorrow", ceviri: "Yarın geleceğim" },
];

const KOY = [
  { gorsel: "kesfet", ad: "Keşfet", metin: "Yeni kalıplar ve kelimeler keşfet, bir tohumdan orman yetiştir." },
  { gorsel: "ogren", ad: "Öğren", metin: "Kısa ve tekrarlı derslerle cümle kurmayı doğal yoldan öğren." },
  { gorsel: "yarat", ad: "Yarat", metin: "Yazarak, dinleyerek ve konuşarak kendi cümlelerini kur." },
];

const BECERILER: { ad: string; xp: number; metin: string; ikon: React.ReactNode }[] = [
  {
    ad: "Dinleme",
    xp: 5,
    metin: "Cümleyi dinle, doğru kelimeyi seç.",
    ikon: (
      <path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2v-3Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3Z" />
    ),
  },
  {
    ad: "Okuma",
    xp: 10,
    metin: "Yaprağı sürükleyip çiçeğe bırak ya da dokunarak seç.",
    ikon: (
      <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4.3 15a1.5 1.5 0 0 1 2.4-1.8L9 15.5" />
    ),
  },
  {
    ad: "Yazma",
    xp: 15,
    metin: "Türkçesini gör, cümleyi öğrendiğin dilde kendin yaz.",
    ikon: <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Zm9.5-13.5 4 4" />,
  },
  {
    ad: "Konuşma",
    xp: 20,
    metin: "Türkçesini gör, cümleyi sesli söyle.",
    ikon: <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0M12 19v3" />,
  },
];

const SEVIYELER = [
  { ad: "Tohum", cef: "A1", gorsel: "tohum", cicek: 90, cumle: 720, metin: "Kendini tanıt: I am, I want, I can" },
  { ad: "Filiz", cef: "A2", gorsel: "filiz", cicek: 90, cumle: 720, metin: "Geçmişi anlat, karşılaştır, plan yap" },
  { ad: "Çiçek", cef: "B1", gorsel: "cicek", cicek: 90, cumle: 720, metin: "Deneyimler, edilgen yapı, dilekler" },
  { ad: "Ağaç", cef: "B2", gorsel: "agac", cicek: 90, cumle: 720, metin: "Keşke, ikna etmek, iş hayatı" },
  { ad: "Orman", cef: "C1", gorsel: "orman", cicek: 90, cumle: 720, metin: "Devrik yapılar, deyimler, resmî anlatım" },
];
const TOPLAM_CUMLE = SEVIYELER.reduce((t, s) => t + s.cumle, 0);
const TOPLAM_CICEK = SEVIYELER.reduce((t, s) => t + s.cicek, 0);

const SSS = [
  {
    s: "Pollangu gerçekten ücretsiz mi?",
    c: "Evet. Tüm seviyeler ve dört beceri ücretsiz. Reklam ya da ücretli üyelik yok.",
  },
  {
    s: "Hesap açmam gerekiyor mu?",
    c: "Hayır. Misafir olarak hemen başlayabilirsin; ilerlemen bu tarayıcıda saklanır. Hesap açarsan ilerlemen hesabına bağlanır.",
  },
  {
    s: "Hangi dilleri öğretiyor?",
    c: `Türkçe konuşanlar için ${dilListesi(HAZIR_DILLER.map((d) => d.ad))}. Her dilde A1'den C1'e beş seviye var; dilini uygulamanın başında seçersin, istediğin zaman değiştirebilirsin.`,
  },
  {
    s: "Hiç İngilizce bilmiyorum, nereden başlamalıyım?",
    c: "“Tohum olarak başla” ile A1 seviyesinden, en temel kalıplardan başlarsın. Biraz biliyorsan “Ormana gir” ile 15 soruluk seviye testini çöz, sana uygun seviyeden devam et.",
  },
  {
    s: "Yazarken küçük bir hata yaparsam ne olur?",
    c: "Cevap kontrolü hoşgörülüdür: büyük-küçük harf, noktalama ve ufak yazım hataları seni yanlış saymaz.",
  },
  {
    s: "Konuşma ve dinleme hangi tarayıcıda çalışır?",
    c: "Tarayıcının ses özelliklerini kullanır; en iyi Chrome ve Edge'de çalışır. Firefox konuşmayı desteklemiyor, orada okuma ve yazma ile devam edebilirsin.",
  },
  {
    s: "Seviyeler nasıl açılıyor?",
    c: "Bir seviyenin %70'ini bitirince sıradaki seviye açılır. Seviye içinde de bir kalıbın en az yarısını bitirince sonraki çiçek açılır.",
  },
];

const ESKI_ADRES_BETIGI = "if(location.hash.indexOf('#/')===0)location.replace('/app')";

/** Kahraman arka planında süzülen polen ve yapraklar (sabit konumlar: sunucu ve istemci aynı). */
const POLEN = Array.from({ length: 16 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  g: 8 + ((i * 53) % 14),
  b: (i * 1.7) % 12,
  s: 6 + ((i * 7) % 10),
  y: i % 3 === 0,
}));

export default function TanitimSayfasi() {
  return (
    <div className="tanitim">
      {/* Eski sitenin adresleri (#/bahce, #/cicek/2/5…) uygulamaya gider. Hash sunucuya gelmediği
          için bu yönlendirme tarayıcıda, sayfa boyanmadan önce yapılır. */}
      <script dangerouslySetInnerHTML={{ __html: ESKI_ADRES_BETIGI }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdMetni(anaSayfaVerisi()) }} />
      <Belir />
      <UstBar />
      <main>
        <Kahraman />
        <Koy />
        <Dene />
        <Beceriler />
        <Hikaye />
        <Diller />
        <SinavBandi />
        <Sorular />
        <Davet />
      </main>
      <AltBilgi />
    </div>
  );
}

function Kahraman() {
  return (
    <section className="kahraman">
      <div className="polen" aria-hidden>
        {POLEN.map((p, i) => (
          <i
            key={i}
            className={p.y ? "polen-yaprak" : ""}
            style={{ left: `${p.x}%`, "--g": `${p.g}s`, "--b": `-${p.b}s`, "--s": `${p.s}px` } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-5 pt-28 pb-44 md:grid-cols-[1.1fr_1fr] md:pt-36 md:pb-52">
        <div className="text-center md:text-left">
          {/* Aranan kelime ("ücretsiz dil öğren") H1'in içinde, rozet görünümünde; markalı cümle büyük başlık. */}
          <h1>
            <span className="rozet">Ücretsiz dil öğren</span>{" "}
            <span className="mt-5 block font-marka text-[2.9rem] leading-[0.98] text-murekkep sm:text-7xl lg:text-[5.2rem]">
              Dili ezberleme,
              <span className="block text-pembe-acik">çiçek gibi büyüt.</span>
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-lg text-murekkep2 md:mx-0">
            Ortada bir kalıp, etrafında sekiz yaprak. Her yaprakta yeni bir cümle kurarsın; Çiçek Yöntemi ile yeni bir
            dili ezberlemeden, kullanarak öğrenirsin.
          </p>
          <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row md:items-center">
            <YaprakDugme href="/app">Hemen başla</YaprakDugme>
            <Link href="/giris" className="dugme-cizgi">
              Hesabım var
            </Link>
          </div>
          <div className="mt-5 flex justify-center md:justify-start">
            <PlayDugmesi />
          </div>
          <p className="mt-6 font-marka text-base tracking-wide text-murekkep2">
            A1 → C1 · 5 seviye · {TOPLAM_CICEK} çiçek · {TOPLAM_CUMLE.toLocaleString("tr-TR")} cümle
          </p>
        </div>
        <CicekDemo kalip={KAHRAMAN_KALIP} yapraklar={KAHRAMAN_YAPRAKLAR} />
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
  );
}

function Koy() {
  return (
    <section className="koy">
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-14 md:grid-cols-3 md:gap-8">
          {KOY.map((k, i) => (
            <div key={k.ad} className="koy-kart" data-belir style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
              {/* Çizimler: scripts/gorsel/koy.py (markanın tam çiçeği: yüz, yapraklar, sap). */}
              <div className="koy-gorsel">
                <Image
                  src={`/img/koy/${k.gorsel}.svg`}
                  alt=""
                  width={300}
                  height={300}
                  unoptimized
                  className="h-full w-auto"
                  style={{ animationDelay: `${i * -1.3}s` }}
                />
              </div>
              <h2 className="koy-baslik font-marka text-5xl text-pembe">{k.ad}</h2>
              <p className="mx-auto mt-3 max-w-xs text-teal-koyu/80">{k.metin}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Dene() {
  return (
    <section id="dene" className="bolum-teal relative overflow-hidden pt-24 pb-20">
      <div className="mx-auto max-w-6xl px-5">
        <Baslik
          ust="Hemen dene"
          baslik="Çiçeği doldur"
          alt="Türkçesini gördüğün cümleyi kur, doğru yaprağı çiçeğe yerleştir. Sekiz yaprak dolunca çiçeğin açar."
        />
        <div className="mt-12" data-belir>
          <MiniOyun kalip={OYUN_KALIP} yapraklar={OYUN_YAPRAKLAR} />
        </div>
      </div>
    </section>
  );
}

function Beceriler() {
  return (
    <section id="beceriler" className="bolum-acik py-24">
      <div className="mx-auto max-w-6xl px-5">
        <Baslik
          ust="Dört beceri"
          baslik="Aynı çiçek, dört yol"
          alt="Önce dinle, sonra oku, yaz ve söyle. Amaç konuşmak: en çok XP konuşmadan gelir."
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {BECERILER.map((b, i) => (
            <li key={b.ad} className="beceri" data-belir style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <span className="beceri-ikon">
                <svg viewBox="0 0 24 24" aria-hidden>
                  {b.ikon}
                </svg>
              </span>
              <h3 className="mt-5 font-marka text-3xl text-teal">{b.ad}</h3>
              <span className="beceri-xp">+{b.xp} XP</span>
              <p className="mt-2 text-teal-koyu/75">{b.metin}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-teal-koyu">
          Küçük yazım hataları, büyük-küçük harf ve noktalama seni yanlış saymaz.
        </p>
      </div>
    </section>
  );
}

function Hikaye() {
  return (
    <section id="hikaye" className="bolum-teal relative overflow-hidden py-24">
      <div className="mx-auto max-w-6xl px-5">
        <Baslik
          ust="Senin hikâyen"
          baslik="Tohumdan ormana"
          alt="Beş seviye, beş büyüme aşaması. Bir seviyenin %70'ini bitirdiğinde sıradaki açılır."
        />
        <ol className="yol mt-14">
          {SEVIYELER.map((s, i) => (
            <li key={s.ad} className="asama" data-belir style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
              <div className="asama-gorsel">
                <Image
                  src={`/img/seviye/${s.gorsel}.svg`}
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
                <p className="mt-1 text-sm text-teal-koyu/75">{s.metin}</p>
                <p className="mt-2 font-marka tracking-wide text-pembe">
                  {s.cicek} çiçek · {s.cumle} cümle
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-14 grid gap-5 md:grid-cols-3" data-belir>
          {[
            ["☀️", "XP", "Doğru cümle başına 5 ile 20 XP; en çoğu konuşmada. Güneşi topla, büyümeni izle."],
            ["💧", "Seri", "Her gün sula, serin uzasın. Az ama her gün."],
            ["🌸", "Bahçe", "Sekiz yaprağı dolan her çiçek bahçende açar."],
          ].map(([ikon, ad, metin]) => (
            <div key={ad} className="hud-kart">
              <span className="hud-ikon" aria-hidden>
                {ikon}
              </span>
              <div>
                <b>{ad}</b>
                <p>{metin}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="giris-serit mt-8" data-belir>
          <Image src="/img/stage-forest-3.webp" alt="" width={194} height={150} className="h-16 w-auto" />
          <p>
            <b className="font-marka text-2xl font-normal text-teal">Biraz İngilizce biliyor musun?</b>
            <br />
            “Ormana gir” ile 15 soruluk seviye testini çöz, uygun seviyeden başla.
          </p>
          <YaprakDugme href="/app" kucuk>
            Seviyemi bul
          </YaprakDugme>
        </div>
      </div>
    </section>
  );
}

/** Hazır diller: her biri kendi sayfasına gider (liste paketlerden üretilir). */
function Diller() {
  return (
    <section id="diller" className="bolum-acik pt-24">
      <div className="mx-auto max-w-4xl px-5">
        <Baslik ust="Diller" baslik={`${HAZIR_DILLER.length} dil, aynı yöntem`} alt="Hangi dili öğrenmek istersin?" />
        <ul className="mt-10 flex flex-wrap justify-center gap-3" data-belir>
          {HAZIR_DILLER.map((d) => (
            <li key={d.kod}>
              <Link href={`/${d.adres}`} className="dil-cip dil-cip-buyuk">
                <Bayrak dil={d} />
                {d.ad}
              </Link>
            </li>
          ))}
        </ul>
        <OneCikanKaliplar kod="en" enFazla={12} />
        <OneCikanKaliplar kod="es" enFazla={8} />
      </div>
    </section>
  );
}

function Sorular() {
  return (
    <section id="sss" className="bolum-acik py-24">
      <div className="mx-auto max-w-3xl px-5">
        <Baslik ust="Sık sorulanlar" baslik="Aklına takılanlar" />
        <div className="mt-12 space-y-3" data-belir>
          {SSS.map((x) => (
            <details key={x.s} className="sss">
              <summary>{x.s}</summary>
              <p>{x.c}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Rehberdeki "our best forest" ekranı: tabelalar ve sırt çantası arasında kâğıt bir davet. */
function Davet() {
  return (
    <section className="bolum-teal davet relative overflow-hidden pt-24 pb-48">
      <div className="relative mx-auto max-w-xl px-5" data-belir>
        <Image src="/img/scene-top.webp" alt="" width={800} height={403} className="davet-ust" />
        <div className="kagit">
          <p className="font-marka text-2xl text-[#7b4198]">hoş geldin</p>
          <h2 className="font-marka text-6xl leading-none text-teal sm:text-7xl">ormanın seni bekliyor</h2>
          <div className="mt-6 grid gap-4 text-left sm:grid-cols-2">
            <div>
              <p className="font-marka text-2xl text-pembe">Misafir olarak</p>
              <p className="text-sm text-teal-koyu/80">
                Kayıt yok. İlerlemen bu tarayıcıda saklanır, tüm seviyeler açık.
              </p>
            </div>
            <div>
              <p className="font-marka text-2xl text-pembe">Hesapla</p>
              <p className="text-sm text-teal-koyu/80">
                Google ya da e-posta ile giriş. İlerlemen hesabına bağlı kalır.
              </p>
            </div>
          </div>
        </div>
        <Image src="/img/scene-bot.webp" alt="" width={800} height={337} className="davet-alt" />
        <div className="relative z-10 -mt-2 flex flex-col items-center gap-4">
          <YaprakDugme href="/app">Hemen başla</YaprakDugme>
          <Link href="/giris" className="font-marka text-lg text-murekkep2 underline-offset-4 hover:underline">
            Giriş yap / Kayıt ol
          </Link>
          <PlayDugmesi />
        </div>
      </div>
      <Cimen />
    </section>
  );
}
