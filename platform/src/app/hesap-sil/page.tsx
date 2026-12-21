import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import { ORTAK_OG } from "../paylasim";
import { HesapSilFormu } from "./HesapSilFormu";

export const metadata: Metadata = {
  title: "Hesabını sil",
  description: "Pollangu hesabını ve bütün verilerini nasıl silebilirsin.",
  alternates: { canonical: "/hesap-sil" },
  openGraph: {
    ...ORTAK_OG,
    url: "/hesap-sil",
    title: "Hesabını sil · Pollangu",
    description: "Pollangu hesabını ve bütün verilerini nasıl silebilirsin.",
  },
};

/**
 * Hesap silme sayfası (Google Play'in "hesap silme URL'si"). Girişliyse silme formu, değilse
 * giriş bağlantısı ve e-posta yolu. Uygulama içinde aynı form Profil ekranında.
 */
export default function HesapSilSayfasi({ searchParams }: PageProps<"/hesap-sil">) {
  return (
    <main className="marka-zemin flex flex-1 justify-center px-4 py-12">
      <article className="gizlilik relative z-10 w-full max-w-2xl rounded-3xl bg-white p-6 text-slate-800 shadow-xl md:p-10">
        <h1 className="marka-baslik text-4xl text-[#287677]">Hesabını sil</h1>
        <Suspense fallback={<p>Yükleniyor…</p>}>
          <Icerik silindiSoz={searchParams.then((s) => s.silindi === "1")} />
        </Suspense>

        <h2>Neler silinir</h2>
        <ul>
          <li>Hesabın (e-posta adresin, Google ile girdiysen adın) ve giriş bilgilerin.</li>
          <li>
            Profilin, öğrenme ilerlemen (XP, seri, çiçekler, seviye testi), Kelime Bahçem, rozetlerin, Sınav Bahçesi
            ilerlemen ve günlük istatistiklerin.
          </li>
          <li>Lig ayarların; adın sıralamadan en geç birkaç dakika içinde kalkar.</li>
          <li>Bildirim kaydın (cihazlarının bildirim belirteçleri).</li>
          <li>Varsa, yöneticilerin hesabına eklediği notlar.</li>
        </ul>
        <p>
          Silme hemen yapılır ve geri alınamaz. Yöneticilerin yaptığı işlemlerin kaydında (ör. sana gönderilen duyuru)
          hesap kimliğin kalabilir; bu kayıt kişisel bilgi içermez. Misafir olarak kullandıysan verin yalnız kendi
          cihazındadır: uygulamadaki Profil › “İlerlemeyi sıfırla” ile ya da tarayıcı/uygulama verisini silerek
          kaldırabilirsin.
        </p>

        <p className="mt-8 flex flex-wrap gap-4">
          <Link href="/gizlilik" className="font-semibold text-[#287677] underline">
            Gizlilik Politikası
          </Link>
          <Link href="/" className="font-semibold text-[#287677] underline">
            Ana sayfaya dön
          </Link>
        </p>
      </article>
    </main>
  );
}

async function Icerik({ silindiSoz }: { silindiSoz: Promise<boolean> }) {
  const [silindi, kullanici] = await Promise.all([silindiSoz, oturumKullanicisi()]);
  if (silindi && !kullanici)
    return (
      <p
        className="rounded-2xl bg-[#e8f5f1] p-4 font-semibold text-[#287677]"
        role="status"
        data-testid="hesap-silindi"
      >
        Hesabın ve bütün verilerin silindi. Pollangu&apos;yu kullandığın için teşekkürler; istersen misafir olarak devam
        edebilir ya da yeniden hesap açabilirsin. 🌱
      </p>
    );
  if (kullanici)
    return (
      <>
        <p>
          <b>{kullanici.eposta ?? kullanici.ad ?? "Hesabın"}</b> ile giriş yaptın. Hesabını ve bütün verilerini buradan
          hemen silebilirsin.
        </p>
        <HesapSilFormu dugmeSinifi="rounded-full border-2 border-[#b23a68] px-5 py-2 font-semibold text-[#b23a68]" />
      </>
    );
  return (
    <>
      <p>Hesabını ve bütün verilerini iki yoldan silebilirsin:</p>
      <ol>
        <li>
          <Link href="/giris?devam=/hesap-sil" className="font-semibold text-[#287677] underline">
            Giriş yap
          </Link>
          , bu sayfaya geri döneceksin; “Hesabımı sil”e bas ve onayla. Uygulamada da aynı düğme Profil ekranının
          altında.
        </li>
        <li>
          Giriş yapamıyorsan hesabına kayıtlı e-posta adresinden{" "}
          <a href="mailto:info@pollangu.com?subject=Hesap%20silme" className="font-semibold text-[#287677] underline">
            info@pollangu.com
          </a>{" "}
          adresine “Hesabımı silin” diye yaz; en geç 30 gün içinde sileriz ve sana haber veririz.
        </li>
      </ol>
    </>
  );
}
