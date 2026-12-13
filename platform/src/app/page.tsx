import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Belir } from "./_tanitim/Belir";
import { CicekDemo, type Yaprak } from "./_tanitim/CicekDemo";
import { MiniOyun } from "./_tanitim/MiniOyun";
import { YaprakDugme } from "./_tanitim/YaprakDugme";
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
  { gorsel: "onb-1", w: 372, ad: "Keşfet", metin: "Yeni kalıplar ve kelimeler keşfet, bir tohumdan orman yetiştir." },
  { gorsel: "onb-2", w: 570, ad: "Öğren", metin: "Kısa ve tekrarlı derslerle cümle kurmayı doğal yoldan öğren." },
  { gorsel: "onb-3", w: 362, ad: "Yarat", metin: "Yazarak, dinleyerek ve konuşarak kendi cümlelerini kur." },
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
    metin: "Türkçesini gör, İngilizce cümleyi kendin yaz.",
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
  { ad: "Tohum", cef: "A1", gorsel: "seed", cicek: 90, cumle: 720, metin: "Kendini tanıt: I am, I want, I can" },
  { ad: "Filiz", cef: "A2", gorsel: "sprout", cicek: 90, cumle: 720, metin: "Geçmişi anlat, karşılaştır, plan yap" },
  { ad: "Çiçek", cef: "B1", gorsel: "flower", cicek: 90, cumle: 720, metin: "Deneyimler, edilgen yapı, dilekler" },
  { ad: "Ağaç", cef: "B2", gorsel: "tree", cicek: 90, cumle: 720, metin: "Keşke, ikna etmek, iş hayatı" },
  { ad: "Orman", cef: "C1", gorsel: "forest", cicek: 90, cumle: 720, metin: "Devrik yapılar, deyimler, resmî anlatım" },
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
    c: "Şu an Türkçe konuşanlar için İngilizce var. İspanyolca, Fransızca, Arapça ve Rusça yolda.",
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
      <Belir />
      <UstBar />
      <main>
        <Kahraman />
        <Koy />
        <Dene />
        <Beceriler />
        <Hikaye />
        <Sorular />
        <Davet />
      </main>
      <AltBilgi />
    </div>
  );
}

function Marka() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Pollangu ana sayfa">
      <Image src="/img/cicek-logo.webp" alt="" width={30} height={48} className="h-10 w-auto" />
      <span className="font-marka text-[2rem] leading-none text-white">pollangu</span>
    </Link>
  );
}

function UstBar() {
  return (
    <header className="ustbar">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Marka />
        <div className="hidden items-center gap-8 font-marka text-lg tracking-wide text-white/85 md:flex">
          <a href="#dene">Dene</a>
          <a href="#beceriler">Beceriler</a>
          <a href="#hikaye">Seviyeler</a>
          <a href="#sss">SSS</a>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/giris" className="hidden font-marka text-lg text-white/90 hover:text-white sm:block">
            Giriş yap
          </Link>
          <YaprakDugme href="/app" kucuk>
            Başla
          </YaprakDugme>
        </div>
      </nav>
    </header>
  );
}

function Cimen() {
  return (
    <div className="cimen" aria-hidden>
      <div className="cimen-arka" />
      <div className="cimen-on" />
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
          <p className="rozet">Ücretsiz · Kayıt gerekmez</p>
          <h1 className="mt-5 font-marka text-[2.9rem] leading-[0.98] text-white sm:text-7xl lg:text-[5.2rem]">
            Dili ezberleme,
            <span className="block text-pembe-acik">çiçek gibi büyüt.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-lg text-lg text-white/85 md:mx-0">
            Ortada bir kalıp, etrafında sekiz yaprak. Her yaprakta yeni bir cümle kurarsın; Çiçek Yöntemi ile
            İngilizceyi ezberlemeden, kullanarak öğrenirsin.
          </p>
          <div className="mt-9 flex flex-col items-center gap-4 sm:flex-row md:items-center">
            <YaprakDugme href="/app">Hemen başla</YaprakDugme>
            <Link href="/giris" className="dugme-cizgi">
              Hesabım var
            </Link>
          </div>
          <p className="mt-6 font-marka text-base tracking-wide text-white/65">
            A1 → C1 · 5 seviye · {TOPLAM_CICEK} çiçek · {TOPLAM_CUMLE.toLocaleString("tr-TR")} cümle
          </p>
        </div>
        <CicekDemo kalip={KAHRAMAN_KALIP} yapraklar={KAHRAMAN_YAPRAKLAR} />
      </div>
      <Image src="/img/pp.webp" alt="" width={320} height={320} className="kahraman-maskot" priority />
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
              <div className="koy-gorsel">
                <Image
                  src={`/img/${k.gorsel}.webp`}
                  alt=""
                  width={k.w}
                  height={720}
                  className="h-full w-auto"
                  style={{ animationDelay: `${i * -1.3}s` }}
                />
              </div>
              <h2 className="mt-6 font-marka text-5xl text-pembe">{k.ad}</h2>
              <p className="mx-auto mt-3 max-w-xs text-teal-koyu/80">{k.metin}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Baslik({ ust, baslik, alt, koyu = false }: { ust: string; baslik: string; alt?: string; koyu?: boolean }) {
  return (
    <div className="mx-auto max-w-2xl text-center" data-belir>
      <p className={`font-marka text-xl tracking-wide ${koyu ? "text-pembe" : "text-krem"}`}>{ust}</p>
      <h2 className={`mt-1 font-marka text-5xl leading-none sm:text-6xl ${koyu ? "text-teal" : "text-white"}`}>
        {baslik}
      </h2>
      {alt && <p className={`mt-4 text-lg ${koyu ? "text-teal-koyu/80" : "text-white/80"}`}>{alt}</p>}
    </div>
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
          koyu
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
        <p className="mt-8 text-center text-teal-koyu/65">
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
                {[1, 2, 3].map((v) => (
                  <Image
                    key={v}
                    src={`/img/stage-${s.gorsel}-${v}.webp`}
                    alt=""
                    width={120}
                    height={96}
                    className={`buyume b${v}`}
                    style={{ "--g": `${i * -0.7}s` } as React.CSSProperties}
                  />
                ))}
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

function Sorular() {
  return (
    <section id="sss" className="bolum-acik py-24">
      <div className="mx-auto max-w-3xl px-5">
        <Baslik koyu ust="Sık sorulanlar" baslik="Aklına takılanlar" />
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
          <Link href="/giris" className="font-marka text-lg text-white/85 underline-offset-4 hover:underline">
            Giriş yap / Kayıt ol
          </Link>
        </div>
      </div>
      <Cimen />
    </section>
  );
}

const DILLER = [
  ["usa", "İngilizce", true],
  ["spain", "İspanyolca", false],
  ["fr", "Fransızca", false],
  ["arb", "Arapça", false],
  ["rs", "Rusça", false],
] as const;

function AltBilgi() {
  return (
    <footer className="altbilgi">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div>
          <Marka />
          <p className="mt-3 max-w-sm text-white/70">Çiçek Yöntemi ile ücretsiz dil öğren. Learn Naturally.</p>
        </div>
        <div>
          <h3 className="font-marka text-xl text-krem">Pollangu</h3>
          <ul className="mt-3 space-y-2 text-white/80">
            <li>
              <Link href="/app">Öğrenmeye başla</Link>
            </li>
            <li>
              <Link href="/giris">Giriş yap</Link>
            </li>
            <li>
              <a href="#sss">Sık sorulanlar</a>
            </li>
            <li>
              <Link href="/gizlilik">Gizlilik Politikası</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-marka text-xl text-krem">Diller</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {DILLER.map(([b, ad, acik]) => (
              <li key={b} className={`dil-cip${acik ? "" : " yakinda"}`}>
                <Image src={`/img/flag-${b}.webp`} alt="" width={24} height={16} className="h-4 w-auto rounded-sm" />
                {ad}
                {!acik && <small>yakında</small>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm text-white/50">
        © 2026 Pollangu · Learn Naturally
      </p>
    </footer>
  );
}
