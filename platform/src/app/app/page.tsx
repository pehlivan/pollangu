import type { Metadata } from "next";
import { PAKETLER } from "@/lib/icerik/paketler";
import { Uygulama } from "./_uyg/Uygulama";
import "./uygulama.css";

export const metadata: Metadata = { title: "Öğren" };

/**
 * Öğrenme uygulaması. İlerleme misafir modunda tarayıcıda (localStorage) tutulur;
 * sayfa statik ön işlenir, kayıt istemcide okunur.
 */
export default function UygulamaSayfasi() {
  return <Uygulama paket={PAKETLER["tr>en"]!} />;
}
