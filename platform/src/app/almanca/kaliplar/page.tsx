import { KalipListesiSayfasi, kalipListesiMetadata } from "../../_tanitim/KalipSayfalari";

export const metadata = kalipListesiMetadata("de");

export default function Sayfa() {
  return <KalipListesiSayfasi kod="de" />;
}
