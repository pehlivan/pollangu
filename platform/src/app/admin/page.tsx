import type { Metadata } from "next";

export const metadata: Metadata = { title: "Yönetim", robots: { index: false } };

/** Admin paneli (geçici). Yetki kontrolü 2. aşamada, modüller 5. aşamada gelecek. */
export default function AdminSayfasi() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">
      <h1 className="font-baslik text-3xl font-extrabold text-teal">Yönetim paneli</h1>
      <p className="mt-2 text-teal-koyu/80">İçerik, kullanıcılar, istatistikler ve oyunlaştırma burada yönetilecek.</p>
    </main>
  );
}
