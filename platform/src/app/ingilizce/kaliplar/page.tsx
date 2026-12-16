import { KalipListesiSayfasi, kalipListesiMetadata } from "../../_tanitim/KalipSayfalari";

export const metadata = kalipListesiMetadata("en");

export default function Sayfa() {
  return <KalipListesiSayfasi kod="en" />;
}
