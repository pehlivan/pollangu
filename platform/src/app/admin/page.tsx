import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { yetkiliMi } from "@/lib/oturum/kurallar";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";

export const metadata: Metadata = { title: "Yönetim", robots: { index: false } };

/** Admin paneli. Yalnızca `admin` ya da `editor` rolü girebilir; modüller 5. aşamada gelecek. */
export default function AdminSayfasi() {
  return (
    <main className="marka-zemin flex-1">
      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pt-14 pb-32">
        <Suspense fallback={<p className="text-white/70">Yükleniyor…</p>}>
          <AdminIcerigi />
        </Suspense>
      </div>
    </main>
  );
}

async function AdminIcerigi() {
  const kullanici = await oturumKullanicisi();
  if (!kullanici) redirect("/giris?devam=/admin");
  if (!yetkiliMi(kullanici.rol, "editor")) {
    return (
      <>
        <h1 className="marka-baslik text-5xl">Yetkin yok</h1>
        <p className="mt-3 text-lg text-white/85">Bu sayfa yalnızca yöneticiler ve editörler içindir.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="marka-baslik text-5xl">Yönetim paneli</h1>
      <p className="mt-3 text-lg text-white/85">
        Hoş geldin {kullanici.ad ?? kullanici.eposta} ({kullanici.rol}). İçerik, kullanıcılar, istatistikler ve
        oyunlaştırma burada yönetilecek.
      </p>
    </>
  );
}
