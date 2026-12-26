import { PLAY_ADRESI } from "@/lib/tanitim/magaza";
import Image from "next/image";
import Link from "next/link";
import { PAKETLER } from "@/lib/icerik/paketler";
import { hazirDiller, type DilBilgisi } from "@/lib/tanitim/diller";
import { YaprakDugme } from "./YaprakDugme";

/* Tanıtım sayfası ile dil sayfalarının ortak parçaları (üst bar, alt bilgi, başlık, çimen). */

export function Marka({ koyuZemin = false }: { koyuZemin?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Pollangu ana sayfa">
      <Image src="/img/cicek-maskot.svg" alt="" width={40} height={40} className="h-10 w-10" unoptimized />
      <span className={`font-marka text-[2rem] leading-none ${koyuZemin ? "text-white" : "text-murekkep"}`}>
        pollangu
      </span>
    </Link>
  );
}

const ANA_BAGLANTILAR: [string, string][] = [
  ["#dene", "Dene"],
  ["#beceriler", "Beceriler"],
  ["#hikaye", "Seviyeler"],
  ["#sinavlar", "Sınavlar"],
  ["#sss", "SSS"],
];

export function UstBar({
  baglantilar = ANA_BAGLANTILAR,
  baslaAdres = "/app",
}: {
  baglantilar?: [string, string][];
  baslaAdres?: string;
}) {
  return (
    <header className="ustbar">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Marka />
        <div className="hidden items-center gap-8 font-marka text-lg tracking-wide text-murekkep2 md:flex">
          {baglantilar.map(([href, ad]) => (
            <a key={href} href={href}>
              {ad}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <Link href="/giris" className="hidden font-marka text-lg text-murekkep2 hover:text-pembe sm:block">
            Giriş yap
          </Link>
          <YaprakDugme href={baslaAdres} kucuk>
            Başla
          </YaprakDugme>
        </div>
      </nav>
    </header>
  );
}

export function Cimen() {
  return (
    <div className="cimen" aria-hidden>
      <div className="cimen-arka" />
      <div className="cimen-on" />
    </div>
  );
}

export function Baslik({ ust, baslik, alt }: { ust: string; baslik: string; alt?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center" data-belir>
      <p className={"font-marka text-xl tracking-wide text-pembe"}>{ust}</p>
      <h2 className={"mt-1 font-marka text-5xl leading-none text-murekkep sm:text-6xl"}>{baslik}</h2>
      {alt && <p className={"mt-4 text-lg text-murekkep2"}>{alt}</p>}
    </div>
  );
}

/** Bayrak görseli; görseli olmayan dillerde (Almanca, İtalyanca) CSS ile çizilir. */
export function Bayrak({ dil }: { dil: Pick<DilBilgisi, "kod" | "bayrak"> }) {
  return dil.bayrak ? (
    <Image src={`/img/flag-${dil.bayrak}.webp`} alt="" width={24} height={16} className="h-4 w-auto rounded-sm" />
  ) : (
    <span className={`bayrak-css bayrak-${dil.kod}`} aria-hidden />
  );
}

/** Yayındaki diller (paketlerden): alt bilgide ve tanıtımda bu listeden üretilir, elle yazılmaz. */
export const HAZIR_DILLER = hazirDiller(PAKETLER);

export function AltBilgi() {
  return (
    <footer className="altbilgi">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1.2fr]">
        <div>
          <Marka koyuZemin />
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
              <Link href="/#sss">Sık sorulanlar</Link>
            </li>
            <li>
              <Link href="/sinavlar">Sınavlar</Link>
            </li>
            <li>
              <Link href="/yds">YDS hazırlık</Link>
            </li>
            <li>
              <a href={PLAY_ADRESI} target="_blank" rel="noopener">
                Android uygulaması
              </a>
            </li>
            <li>
              <Link href="/gizlilik">Gizlilik Politikası</Link>
            </li>
            <li>
              <Link href="/hesap-sil">Hesap silme</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="font-marka text-xl text-krem">Diller</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {HAZIR_DILLER.map((d) => (
              <li key={d.kod}>
                <Link href={`/${d.adres}`} className="dil-cip">
                  <Bayrak dil={d} />
                  {d.ad}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-5 text-center text-sm text-white/75">
        © 2026 Pollangu · Learn Naturally
      </p>
    </footer>
  );
}
