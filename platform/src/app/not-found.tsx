import Link from "next/link";

export default function BulunamadiSayfasi() {
  return (
    <main className="marka-zemin flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-32 text-center">
      <p className="marka-baslik relative z-10 text-8xl text-[#d9507c]">404</p>
      <h1 className="marka-baslik relative z-10 text-5xl">Bu sayfa bulunamadı</h1>
      <p className="relative z-10 text-murekkep2">Bu patika ormanda bir yere çıkmıyor.</p>
      <Link href="/" className="marka-dugme relative z-10">
        Ana sayfaya dön
      </Link>
    </main>
  );
}
