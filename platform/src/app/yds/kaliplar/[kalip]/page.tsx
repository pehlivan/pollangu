import type { Metadata } from "next";
import { YdsKalipSayfasi, ydsKalipMetadata, ydsKalipParametreleri } from "../../../_tanitim/YdsSayfalari";

export function generateStaticParams() {
  return ydsKalipParametreleri();
}

export async function generateMetadata({ params }: PageProps<"/yds/kaliplar/[kalip]">): Promise<Metadata> {
  return ydsKalipMetadata((await params).kalip);
}

export default async function Sayfa({ params }: PageProps<"/yds/kaliplar/[kalip]">) {
  return <YdsKalipSayfasi slug={(await params).kalip} />;
}
