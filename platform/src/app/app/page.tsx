import type { Metadata } from "next";
import { paketIskeleti } from "@/lib/icerik/ozet";
import { PAKETLER } from "@/lib/icerik/paketler";
import { Uygulama } from "./_uyg/Uygulama";
import "./uygulama.css";
import "./tasarim.css";
import "./kelime.css";
import "./lig.css";
import "./rozet.css";
import "./karsilama.css";
import "./istatistik.css";
import "./sinav.css";
import "./yeni-tema.css";

export const metadata: Metadata = {
  title: "Öğren",
  // Uygulama ekranı aramada çıkmaz (ana sayfa ve dil sayfaları çıkar); bağlantılar yine izlenir.
  robots: { index: false, follow: true },
};

/**
 * Öğrenme uygulaması. İlerleme misafir modunda tarayıcıda (localStorage) tutulur;
 * sayfa statik ön işlenir, kayıt istemcide okunur. Sayfayla yalnız çevirisiz iskelet gelir;
 * çeviriler seviye seviye `/icerik/tr-en/<seviye>` adresinden yüklenir.
 */
export default function UygulamaSayfasi() {
  return <Uygulama paket={paketIskeleti(PAKETLER["tr>en"]!)} />;
}
