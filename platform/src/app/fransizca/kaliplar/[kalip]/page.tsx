import type { Metadata } from "next";
import { KalipSayfasiGorunumu, kalipParametreleri, kalipSayfasiMetadata } from "../../../_tanitim/KalipSayfalari";

const KOD = "fr";

export function generateStaticParams() {
  return kalipParametreleri(KOD);
}

export async function generateMetadata({ params }: PageProps<"/fransizca/kaliplar/[kalip]">): Promise<Metadata> {
  return kalipSayfasiMetadata(KOD, (await params).kalip);
}

export default async function Sayfa({ params }: PageProps<"/fransizca/kaliplar/[kalip]">) {
  return <KalipSayfasiGorunumu kod={KOD} slug={(await params).kalip} />;
}
