import Link from "next/link";

export default function BulunamadiSayfasi() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-baslik text-3xl font-extrabold text-teal">Bu sayfa bulunamadı</h1>
      <Link href="/" className="font-bold text-pembe underline">
        Ana sayfaya dön
      </Link>
    </main>
  );
}
