import Image from "next/image";
import Link from "next/link";

/** Tanıtım sayfası (geçici). Asıl tasarım 4. aşamada yapılacak. */
export default function TanitimSayfasi() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <Image
        src="/img/logo.webp"
        alt="pollangu — Learn Naturally"
        width={320}
        height={120}
        priority
        className="h-auto w-64"
      />
      <h1 className="font-baslik text-4xl font-extrabold text-teal sm:text-5xl">Dili ezberleme, kullanarak öğren.</h1>
      <p className="max-w-xl text-lg text-teal-koyu/80">
        Merkezde bir kalıp, etrafında sekiz yaprak. Çiçek Yöntemi ile her gün birkaç dakikada cümle kurmayı öğren.
        Tamamen ücretsiz.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/app"
          className="rounded-full bg-teal px-8 py-3 font-baslik font-bold text-krem shadow hover:bg-teal-koyu"
        >
          Uygulamaya gir →
        </Link>
        <Link
          href="/giris"
          className="rounded-full border-2 border-teal px-8 py-3 font-baslik font-bold text-teal hover:bg-teal/10"
        >
          Giriş yap
        </Link>
      </div>
    </main>
  );
}
