import { KalipListesiSayfasi, kalipListesiMetadata } from "../../_tanitim/KalipSayfalari";

export const metadata = kalipListesiMetadata("it");

export default function Sayfa() {
  return <KalipListesiSayfasi kod="it" />;
}
