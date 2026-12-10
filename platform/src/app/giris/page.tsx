import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { CikisDugmesi, GirisFormu } from "./GirisFormu";

export const metadata: Metadata = { title: "Giriş" };

/** Yalnızca kendi sitemizdeki bir yola dönülür (açık yönlendirme olmasın). */
const guvenliYol = (y: unknown) => (typeof y === "string" && /^\/(?![/\\])/.test(y) ? y : "/app");

export default function GirisSayfasi({ searchParams }: PageProps<"/giris">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="font-baslik text-3xl font-extrabold text-teal">Giriş yap</h1>
      <p className="text-teal-koyu/80">İlerlemen hesabına kaydedilsin, her cihazda kaldığın yerden devam et.</p>
      <Suspense fallback={<p className="text-sm text-teal-koyu/60">Yükleniyor…</p>}>
        <GirisAlani devamSoz={searchParams.then((s) => guvenliYol(s.devam))} />
      </Suspense>
      <Link href="/app" className="text-center text-sm text-teal underline">
        Misafir olarak devam et
      </Link>
    </main>
  );
}

async function GirisAlani({ devamSoz }: { devamSoz: Promise<string> }) {
  const [devam, kullanici] = await Promise.all([devamSoz, oturumKullanicisi()]);
  if (kullanici) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-white/70 p-5 shadow-sm">
        <p>
          <span className="font-semibold">{kullanici.ad ?? kullanici.eposta ?? "Hesabın"}</span> ile giriş yaptın.
        </p>
        <Link href={devam} className="rounded-full bg-teal px-6 py-2 text-center font-baslik font-bold text-krem">
          Devam et
        </Link>
        <CikisDugmesi />
      </div>
    );
  }
  return <GirisFormu devam={devam} />;
}
