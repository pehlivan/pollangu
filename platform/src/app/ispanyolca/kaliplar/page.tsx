import { KalipListesiSayfasi, kalipListesiMetadata } from "../../_tanitim/KalipSayfalari";

export const metadata = kalipListesiMetadata("es");

export default function Sayfa() {
  return <KalipListesiSayfasi kod="es" />;
}
