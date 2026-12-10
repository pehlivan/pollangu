import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Giriş" };

/** Giriş sayfası (geçici). Firebase girişi 2. aşamada bağlanacak. */
export default function GirisSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="font-baslik text-3xl font-extrabold text-teal">Giriş yap</h1>
      <p className="text-teal-koyu/80">Hesapla giriş yakında burada. Şimdilik misafir olarak devam edebilirsin.</p>
      <Link href="/app" className="rounded-full bg-teal px-6 py-3 text-center font-baslik font-bold text-krem">
        Misafir olarak devam et
      </Link>
    </main>
  );
}
