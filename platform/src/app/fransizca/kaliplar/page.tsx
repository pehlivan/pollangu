import { KalipListesiSayfasi, kalipListesiMetadata } from "../../_tanitim/KalipSayfalari";

export const metadata = kalipListesiMetadata("fr");

export default function Sayfa() {
  return <KalipListesiSayfasi kod="fr" />;
}
