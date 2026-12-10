import type { Metadata } from "next";
import { PAKETLER } from "@/lib/icerik/paketler";
import { seviyeToplami } from "@/lib/ogrenme/ilerleme";

export const metadata: Metadata = { title: "Öğren" };

/** Öğrenme uygulaması (geçici). Mevcut deneyim 3. aşamada buraya taşınacak. */
export default function UygulamaSayfasi() {
  const paket = PAKETLER["tr>en"]!;
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-6 py-10">
      <h1 className="mb-6 font-baslik text-3xl font-extrabold text-teal">Türkçe → İngilizce</h1>
      <ul className="flex flex-col gap-3" data-testid="seviyeler">
        {paket.seviyeler.map((s, i) => (
          <li key={s.ad} className="flex items-center justify-between rounded-2xl bg-white/70 px-5 py-4 shadow-sm">
            <span className="font-baslik font-bold">{s.ad}</span>
            <span className="text-sm text-teal-koyu/70">
              {s.cef} · {s.kaliplar.length} kalıp · {seviyeToplami(paket, i)} cümle
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}
