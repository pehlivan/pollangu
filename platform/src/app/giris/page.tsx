import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { CikisDugmesi, GirisFormu } from "./GirisFormu";

export const metadata: Metadata = {
  title: "Giriş",
  // Arama sonuçlarında ana sayfa ve dil sayfaları çıksın; bağlantılar yine izlenir.
  robots: { index: false, follow: true },
};

/** Yalnızca kendi sitemizdeki bir yola dönülür (açık yönlendirme olmasın). */
const guvenliYol = (y: unknown) => (typeof y === "string" && /^\/(?![/\\])/.test(y) ? y : "/app");

export default function GirisSayfasi({ searchParams }: PageProps<"/giris">) {
  return (
    <main className="marka-zemin flex flex-1 items-center">
      <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-6 px-5 pt-6 pb-24 md:gap-10 md:pt-12 md:pb-32 md:grid-cols-[1fr_440px]">
        <div className="text-center md:text-left">
          <Link href="/" aria-label="Pollangu ana sayfa" className="inline-flex items-center gap-2">
            <Image src="/img/cicek-maskot.svg" alt="" width={40} height={40} className="h-10 w-10" unoptimized />
            <span className="marka-baslik text-[2rem]">pollangu</span>
          </Link>
          <Image
            src="/img/cicek-maskot.svg"
            unoptimized
            alt=""
            width={320}
            height={320}
            priority
            className="mx-auto mt-8 hidden h-40 w-40 rounded-full shadow-xl md:mx-0 md:block"
          />
          <p className="marka-baslik mt-3 text-2xl text-pembe md:mt-6">Merhaba!</p>
          <h1 className="marka-baslik mt-1 text-5xl sm:text-6xl">Giriş yap</h1>
          <p className="mx-auto mt-4 hidden max-w-sm text-lg text-murekkep2 md:mx-0 md:block">
            İlerlemen hesabına kaydedilsin, her cihazda kaldığın yerden devam et.
          </p>
        </div>
        <div className="marka-kart flex flex-col gap-4 p-5 sm:gap-5 sm:p-8">
          <Suspense fallback={<p className="text-sm text-teal-koyu/60">Yükleniyor…</p>}>
            <GirisAlani
              devamSoz={searchParams.then((s) => guvenliYol(s.devam))}
              kayitSoz={searchParams.then((s) => s.kayit === "1")}
            />
          </Suspense>
          <Link href="/app" className="text-center font-marka text-lg text-teal hover:text-pembe">
            Misafir olarak devam et
          </Link>
          <p className="text-center text-xs text-teal-koyu/70">
            Giriş yaparak ya da hesap açarak{" "}
            <Link href="/gizlilik" className="underline hover:text-pembe">
              Gizlilik Politikası
            </Link>
            &apos;nı okuduğunu kabul edersin.
          </p>
        </div>
      </div>
    </main>
  );
}

async function GirisAlani({ devamSoz, kayitSoz }: { devamSoz: Promise<string>; kayitSoz: Promise<boolean> }) {
  const [devam, kayit, kullanici] = await Promise.all([devamSoz, kayitSoz, oturumKullanicisi()]);
  if (kullanici) {
    return (
      <div className="flex flex-col gap-3">
        <p>
          <span className="font-semibold">{kullanici.ad ?? kullanici.eposta ?? "Hesabın"}</span> ile giriş yaptın.
        </p>
        <Link href={devam} className="marka-dugme">
          Devam et
        </Link>
        <CikisDugmesi />
      </div>
    );
  }
  return <GirisFormu devam={devam} kayitIle={kayit} />;
}
