import type { Metadata } from "next";
import { KalipSayfasiGorunumu, kalipParametreleri, kalipSayfasiMetadata } from "../../../_tanitim/KalipSayfalari";

const KOD = "es";

export function generateStaticParams() {
  return kalipParametreleri(KOD);
}

export async function generateMetadata({ params }: PageProps<"/ispanyolca/kaliplar/[kalip]">): Promise<Metadata> {
  return kalipSayfasiMetadata(KOD, (await params).kalip);
}

export default async function Sayfa({ params }: PageProps<"/ispanyolca/kaliplar/[kalip]">) {
  return <KalipSayfasiGorunumu kod={KOD} slug={(await params).kalip} />;
}
