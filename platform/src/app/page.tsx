import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./tanitim.css";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Örnek çiçek: Tohum seviyesindeki "I" kalıbı ve sekiz yaprağı (içerikten birebir). */
const ORNEK_KALIP = "I";
const ORNEK_YAPRAKLAR = [
  "know",
  "want",
  "speak English",
  "like music",
  "read books",
  "write emails",
  "eat breakfast",
  "drink water",
];
const SECILI = 2; // "speak English"

const ADIMLAR = [
  {
    no: "1",
    baslik: "Kalıbı al",
    metin: "Çiçeğin ortasında bir cümle kalıbı var: I, I can, I need… Her ders tek bir kalıba odaklanır.",
  },
  {
    no: "2",
    baslik: "Yaprakları ekle",
    metin: "Etrafındaki sekiz yaprak, kalıbı tamamlayan kelimeler. Her yaprak yeni ve anlamlı bir cümle demek.",
  },
  {
    no: "3",
    baslik: "Cümleyi kur",
    metin: "Türkçesini görürsün, İngilizcesini sen kurarsın. Doğru cevapta yaprak açılır, çiçeğin büyür.",
  },
];

const BECERILER = [
  { ikon: "👆", ad: "Okuma", metin: "Yaprağı sürükleyip çiçeğe bırak ya da dokunarak seç." },
  { ikon: "🎧", ad: "Dinleme", metin: "Cümleyi dinle, doğru kelimeyi seç." },
  { ikon: "✍️", ad: "Yazma", metin: "Türkçesini gör, İngilizce cümleyi kendin yaz." },
  { ikon: "🎙️", ad: "Konuşma", metin: "Türkçesini gör, cümleyi sesli söyle." },
];

const SEVIYELER = [
  {
    ad: "Tohum",
    cef: "A1",
    gorsel: "seed",
    cicek: 17,
    cumle: 90,
    metin: "Temel kalıplar: I am, I can, I will ve günlük fiiller.",
  },
  {
    ad: "Filiz",
    cef: "A2",
    gorsel: "sprout",
    cicek: 90,
    cumle: 720,
    metin: "Günlük konuşma kalıpları: istek, gereklilik ve öneri.",
  },
  {
    ad: "Çiçek",
    cef: "B1",
    gorsel: "flower",
    cicek: 90,
    cumle: 720,
    metin: "Akıcı cümleler: bağlaçlar, zaman ve ilişki yapıları.",
  },
  { ad: "Ağaç", cef: "B2", gorsel: "tree", cicek: 90, cumle: 720, metin: "Koşul cümleleri ve daha karmaşık yapılar." },
  {
    ad: "Orman",
    cef: "C1",
    gorsel: "forest",
    cicek: 90,
    cumle: 720,
    metin: "İleri düzey: ters çevrilmiş yapılar ve resmî anlatım.",
  },
];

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
    c: "Şu an Türkçe konuşanlar için İngilizce var. İspanyolca, Fransızca, Almanca ve başka diller yolda.",
  },
  {
    s: "Hiç İngilizce bilmiyorum, nereden başlamalıyım?",
    c: "“Tohum olarak başla” seçeneğiyle A1 seviyesinden, en temel kalıplardan başlarsın. Biraz biliyorsan “Ormana gir” ile 10 soruluk seviye testini çözebilir, uygun seviyeden devam edebilirsin.",
  },
  {
    s: "Yazarken küçük bir hata yaparsam ne olur?",
    c: "Cevap kontrolü hoşgörülüdür: büyük-küçük harf, noktalama ve ufak yazım hataları seni yanlış saymaz.",
  },
  {
    s: "Konuşma ve dinleme hangi tarayıcıda çalışır?",
    c: "Tarayıcının ses tanıma özelliğini kullanır; en iyi Chrome ve Edge'de çalışır. Firefox konuşmayı desteklemiyor, orada okuma ve yazma ile devam edebilirsin.",
  },
  {
    s: "Seviyeler nasıl açılıyor?",
    c: "Bir seviyenin %70'ini bitirince sıradaki seviye açılır. Seviye içinde de bir kalıbın en az yarısını bitirince sonraki çiçek açılır.",
  },
];

const ESKI_ADRES_BETIGI = "if(location.hash.indexOf('#/')===0)location.replace('/app')";

export default function TanitimSayfasi() {
  return (
    <div className="tanitim">
      {/* Eski sitenin adresleri (#/bahce, #/cicek/2/5…) uygulamaya gider. Hash sunucuya gelmediği
          için bu yönlendirme tarayıcıda, sayfa boyanmadan önce yapılır. */}
      <script dangerouslySetInnerHTML={{ __html: ESKI_ADRES_BETIGI }} />
      <UstBar />
      <main>
        <Kahraman />
        <DilSerit />
        <Yontem />
        <Beceriler />
        <Bahce />
        <Seviyeler />
        <Hesap />
        <Sorular />
        <SonCagri />
      </main>
      <AltBilgi />
    </div>
  );
}

function Marka() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Pollangu ana sayfa">
      <Image src="/img/nv-flower.webp" alt="" width={20} height={35} className="h-8 w-auto" />
      <span className="font-marka text-3xl leading-none text-teal">pollangu</span>
    </Link>
  );
}

function UstBar() {
  return (
    <header className="ustbar sticky top-0 z-30">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Marka />
        <div className="hidden items-center gap-7 text-sm font-semibold md:flex">
          <a href="#yontem" className="hover:text-teal">
            Çiçek Yöntemi
          </a>
          <a href="#beceriler" className="hover:text-teal">
            Beceriler
          </a>
          <a href="#seviyeler" className="hover:text-teal">
            Seviyeler
          </a>
          <a href="#sss" className="hover:text-teal">
            SSS
          </a>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/giris"
            className="hidden rounded-full px-4 py-2 text-sm font-bold text-teal hover:bg-teal/10 sm:block"
          >
            Giriş yap
          </Link>
          <Link href="/app" className="dugme dugme-kucuk">
            Başla
          </Link>
        </div>
      </nav>
    </header>
  );
}

function Kahraman() {
  return (
    <section className="kahraman relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-20 md:grid-cols-[1.05fr_1fr] md:pt-16 md:pb-28">
        <div className="text-center md:text-left">
          <p className="etiket">Ücretsiz · Kayıt gerekmez</p>
          <h1 className="mt-4 font-baslik text-4xl leading-[1.08] font-extrabold text-teal sm:text-5xl lg:text-6xl">
            Dili ezberleme,
            <br />
            <span className="vurgu">çiçek gibi</span> büyüt.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-teal-koyu/85 md:mx-0">
            Pollangu, Çiçek Yöntemi ile İngilizce öğretir: ortada bir cümle kalıbı, etrafında sekiz yaprak. Her yaprakta
            yeni bir cümle kurar, günde birkaç dakikada konuşmaya başlarsın.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row md:items-start">
            <Link href="/app" className="dugme">
              Hemen başla →
            </Link>
            <Link href="/giris" className="dugme-ikincil">
              Hesabım var
            </Link>
          </div>
          <p className="mt-5 text-sm text-teal-koyu/70">
            Türkçe → İngilizce · A1&apos;den C1&apos;e 5 seviye · {TOPLAM_CUMLE.toLocaleString("tr-TR")} cümle
          </p>
        </div>
        <OrnekCicek />
      </div>
      <Image src="/img/grass.webp" alt="" width={900} height={256} className="cimen" aria-hidden />
    </section>
  );
}

/** Dil şeridi: şu an yalnız Türkçe → İngilizce açık, diğerleri yakında. */
function DilSerit() {
  return (
    <div className="dil-serit">
      <ul className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2 px-5 py-4">
        <li className="dil-cip aktif">
          <Image src="/img/flag-usa.webp" alt="" width={24} height={16} className="h-4 w-auto rounded-sm" />
          İngilizce
        </li>
        {YAKINDA.map(([b, ad]) => (
          <li key={b} className="dil-cip opacity-70">
            <Image src={`/img/flag-${b}.webp`} alt="" width={24} height={16} className="h-4 w-auto rounded-sm" />
            {ad} <small>yakında</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TOPLAM_CUMLE = SEVIYELER.reduce((t, s) => t + s.cumle, 0);

/** Kahramandaki çiçek: kalıp ortada, yapraklar çevrede; seçili yaprak cümleyi gösterir. */
function OrnekCicek() {
  return (
    <figure className="cicek-sahne" aria-label="Çiçek Yöntemi örneği: I kalıbı ve sekiz yaprak">
      <div className="cicek">
        {ORNEK_YAPRAKLAR.map((y, i) => (
          <span
            key={y}
            lang="en"
            className={`yaprak${i === SECILI ? " secili" : ""}`}
            style={{ "--a": `${(360 / ORNEK_YAPRAKLAR.length) * i - 90}deg`, "--i": i } as React.CSSProperties}
          >
            {y}
          </span>
        ))}
        <span className="cekirdek" lang="en">
          {ORNEK_KALIP}
        </span>
      </div>
      <figcaption className="cumle-kart">
        <span className="text-xs font-bold tracking-wider text-pembe uppercase">Cümlen</span>
        <span className="block font-baslik text-xl font-extrabold text-teal" lang="en">
          {ORNEK_KALIP} {ORNEK_YAPRAKLAR[SECILI]}
        </span>
        <span className="block text-sm text-teal-koyu/75">İngilizce konuşuyorum</span>
        <span className="xp-rozet">+10 XP ☀️</span>
      </figcaption>
      <Image src="/img/pp.webp" alt="Pollangu çiçeği" width={160} height={160} className="maskot" />
    </figure>
  );
}

function Bolum({
  id,
  ust,
  baslik,
  alt,
  children,
  className = "",
}: {
  id?: string;
  ust: string;
  baslik: string;
  alt?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`bolum ${className}`}>
      <div className="mx-auto max-w-6xl px-5">
        <div className="mx-auto max-w-2xl text-center">
          <p className="etiket">{ust}</p>
          <h2 className="mt-3 font-baslik text-3xl font-extrabold text-teal sm:text-4xl">{baslik}</h2>
          {alt && <p className="mt-4 text-lg text-teal-koyu/80">{alt}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

function Yontem() {
  return (
    <Bolum
      id="yontem"
      ust="Çiçek Yöntemi"
      baslik="Bir kalıp, sekiz yeni cümle"
      alt="Kelime listesi ezberlemek yerine, dilin en çok kullanılan kalıplarını gerçek cümlelerde tekrar edersin. Kalıp oturdukça cümle kurmak kendiliğinden gelir."
    >
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {ADIMLAR.map((a) => (
          <li key={a.no} className="kart">
            <span className="adim-no">{a.no}</span>
            <h3 className="mt-4 font-baslik text-xl font-extrabold text-teal">{a.baslik}</h3>
            <p className="mt-2 text-teal-koyu/80">{a.metin}</p>
          </li>
        ))}
      </ol>
      <div className="denklem mt-8" aria-label="Örnek: I can artı help you eşittir I can help you">
        <span className="d-kalip" lang="en">
          I can
        </span>
        <span className="d-isaret">+</span>
        <span className="d-yaprak" lang="en">
          help you
        </span>
        <span className="d-isaret">=</span>
        <span className="d-sonuc">
          <b lang="en">I can help you</b>
          <small>Sana yardım edebilirim</small>
        </span>
      </div>
    </Bolum>
  );
}

function Beceriler() {
  return (
    <Bolum
      id="beceriler"
      ust="Dört beceri"
      baslik="Aynı çiçek, dört farklı yoldan"
      alt="Her çiçeği istediğin beceriyle çalışabilirsin. Hangisini seçersen seç, her doğru cevap aynı XP'yi kazandırır."
      className="bolum-beyaz"
    >
      <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {BECERILER.map((b) => (
          <li key={b.ad} className="kart text-center">
            <span className="beceri-ikon" aria-hidden>
              {b.ikon}
            </span>
            <h3 className="mt-4 font-baslik text-xl font-extrabold text-teal">{b.ad}</h3>
            <p className="mt-2 text-teal-koyu/80">{b.metin}</p>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm text-teal-koyu/65">
        Küçük yazım hataları, büyük-küçük harf ve noktalama seni yanlış saymaz.
      </p>
    </Bolum>
  );
}

function Bahce() {
  return (
    <section className="bolum">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2">
        <div className="bahce-gorsel" aria-hidden>
          <Image src="/img/scene-top.webp" alt="" width={800} height={403} className="w-full" />
          <div className="hud">
            <span>
              💧 <b>7</b> gün seri
            </span>
            <span>
              ☀️ <b>340</b> XP
            </span>
          </div>
        </div>
        <div>
          <p className="etiket">Bahçen</p>
          <h2 className="mt-3 font-baslik text-3xl font-extrabold text-teal sm:text-4xl">
            Her gün biraz sula, bahçen büyüsün
          </h2>
          <ul className="mt-6 space-y-4 text-lg">
            <li className="madde">
              <span aria-hidden>🌸</span>
              <span>
                <b>Çiçek:</b> sekiz yaprağın hepsini doğru kurduğunda çiçeğin tamamen açar ve bahçene eklenir.
              </span>
            </li>
            <li className="madde">
              <span aria-hidden>☀️</span>
              <span>
                <b>XP:</b> her doğru cümle +10 XP. Güneş ışığını topla, ne kadar ilerlediğini gör.
              </span>
            </li>
            <li className="madde">
              <span aria-hidden>💧</span>
              <span>
                <b>Seri:</b> her gün çalıştıkça serin uzar. Küçük ama düzenli adımlar, dili kalıcı yapar.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function Seviyeler() {
  return (
    <Bolum
      id="seviyeler"
      ust="Tohumdan ormana"
      baslik="5 seviye, A1'den C1'e"
      alt="Her seviye bir büyüme aşaması. Bir seviyenin %70'ini bitirdiğinde sıradaki açılır."
      className="bolum-beyaz"
    >
      <ol className="seviye-yol mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {SEVIYELER.map((s, i) => (
          <li key={s.ad} className="kart seviye-kart">
            <div className="flex h-24 items-end justify-center">
              <Image
                src={`/img/stage-${s.gorsel}-3.webp`}
                alt=""
                width={120}
                height={96}
                className="h-full w-auto object-contain"
              />
            </div>
            <div className="mt-4 flex items-center justify-between">
              <h3 className="font-baslik text-xl font-extrabold text-teal">
                {i + 1}. {s.ad}
              </h3>
              <span className="cef">{s.cef}</span>
            </div>
            <p className="mt-2 text-sm text-teal-koyu/80">{s.metin}</p>
            <p className="mt-3 text-xs font-semibold text-teal-koyu/60">
              {s.cicek} çiçek · {s.cumle} cümle
            </p>
          </li>
        ))}
      </ol>
      <div className="test-serit mt-8">
        <Image src="/img/stage-forest-3.webp" alt="" width={90} height={70} className="h-14 w-auto" />
        <p>
          <b>Biraz İngilizce biliyor musun?</b> “Ormana gir” ile 10 soruluk seviye testini çöz, sana uygun seviyeden
          başla.
        </p>
        <Link href="/app" className="dugme dugme-kucuk whitespace-nowrap">
          Seviyemi bul
        </Link>
      </div>
    </Bolum>
  );
}

function Hesap() {
  return (
    <Bolum
      ust="Nasıl başlarsın?"
      baslik="Misafir ol ya da hesap aç"
      alt="İkisi de ücretsiz. İstersen misafir başla, sonra hesap aç."
    >
      <div className="mt-12 grid gap-5 md:grid-cols-2">
        <div className="kart">
          <span className="text-3xl" aria-hidden>
            🌱
          </span>
          <h3 className="mt-3 font-baslik text-2xl font-extrabold text-teal">Misafir olarak</h3>
          <ul className="tik-liste mt-4">
            <li>Kayıt yok, e-posta yok, hemen başla</li>
            <li>Tüm seviyeler ve dört beceri açık</li>
            <li>İlerlemen bu tarayıcıda saklanır</li>
          </ul>
          <Link href="/app" className="dugme mt-6 inline-block">
            Misafir başla
          </Link>
        </div>
        <div className="kart kart-vurgu">
          <span className="text-3xl" aria-hidden>
            🌳
          </span>
          <h3 className="mt-3 font-baslik text-2xl font-extrabold text-teal">Hesapla</h3>
          <ul className="tik-liste mt-4">
            <li>Google ya da e-posta ile giriş</li>
            <li>İlerlemen hesabına bağlı kalır</li>
            <li>Başka cihazdan kaldığın yerden devam et</li>
          </ul>
          <Link href="/giris" className="dugme-ikincil mt-6 inline-block">
            Giriş yap / Kayıt ol
          </Link>
        </div>
      </div>
    </Bolum>
  );
}

function Sorular() {
  return (
    <Bolum id="sss" ust="Sık sorulanlar" baslik="Aklına takılanlar" className="bolum-beyaz">
      <div className="mx-auto mt-10 max-w-3xl space-y-3">
        {SSS.map((x) => (
          <details key={x.s} className="sss">
            <summary>{x.s}</summary>
            <p>{x.c}</p>
          </details>
        ))}
      </div>
    </Bolum>
  );
}

function SonCagri() {
  return (
    <section className="son-cagri">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-5 py-20 text-center">
        <Image src="/img/pp.webp" alt="" width={320} height={320} className="h-36 w-36 rounded-full shadow-lg" />
        <h2 className="font-baslik text-3xl font-extrabold text-krem sm:text-4xl">İlk tohumunu bugün ek.</h2>
        <p className="max-w-xl text-lg text-krem/85">İlk çiçeğini açmak birkaç dakika sürer. Kayıt gerekmez.</p>
        <Link href="/app" className="dugme dugme-altin">
          Ücretsiz başla →
        </Link>
      </div>
    </section>
  );
}

const YAKINDA = [
  ["spain", "İspanyolca"],
  ["fr", "Fransızca"],
  ["arb", "Arapça"],
  ["rs", "Rusça"],
] as const;

function AltBilgi() {
  return (
    <footer className="altbilgi">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Marka />
          <p className="mt-3 max-w-sm text-sm text-teal-koyu/75">
            Çiçek Yöntemi ile ücretsiz dil öğren. Learn Naturally.
          </p>
        </div>
        <div>
          <h3 className="text-sm font-bold text-teal">Pollangu</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/app">Öğrenmeye başla</Link>
            </li>
            <li>
              <Link href="/giris">Giriş yap</Link>
            </li>
            <li>
              <a href="#sss">Sık sorulanlar</a>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-teal">Yakında</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {YAKINDA.map(([b, ad]) => (
              <li key={b} className="dil-cip">
                <Image src={`/img/flag-${b}.webp`} alt="" width={24} height={16} className="h-4 w-auto rounded-sm" />
                {ad}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="border-t border-teal/15 py-5 text-center text-xs text-teal-koyu/60">
        © 2026 Pollangu · Learn Naturally
      </p>
    </footer>
  );
}
