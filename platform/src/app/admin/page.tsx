import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { yetkiliMi } from "@/lib/oturum/kurallar";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";

export const metadata: Metadata = { title: "Yönetim", robots: { index: false } };

/** Admin paneli. Yalnızca `admin` ya da `editor` rolü girebilir; modüller 5. aşamada gelecek. */
export default function AdminSayfasi() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <Suspense fallback={<p className="text-teal-koyu/60">Yükleniyor…</p>}>
        <AdminIcerigi />
      </Suspense>
    </main>
  );
}

async function AdminIcerigi() {
  const kullanici = await oturumKullanicisi();
  if (!kullanici) redirect("/giris?devam=/admin");
  if (!yetkiliMi(kullanici.rol, "editor")) {
    return (
      <>
        <h1 className="font-baslik text-3xl font-extrabold text-teal">Yetkin yok</h1>
        <p className="mt-2 text-teal-koyu/80">Bu sayfa yalnızca yöneticiler ve editörler içindir.</p>
      </>
    );
  }
  return (
    <>
      <h1 className="font-baslik text-3xl font-extrabold text-teal">Yönetim paneli</h1>
      <p className="mt-2 text-teal-koyu/80">
        Hoş geldin {kullanici.ad ?? kullanici.eposta} ({kullanici.rol}). İçerik, kullanıcılar, istatistikler ve
        oyunlaştırma burada yönetilecek.
      </p>
    </>
  );
}
