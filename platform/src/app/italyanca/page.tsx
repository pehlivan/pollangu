import { DilSayfasi, dilSayfasiMetadata } from "../_tanitim/DilSayfasi";

export const metadata = dilSayfasiMetadata("it");

export default function Sayfa() {
  return <DilSayfasi kod="it" />;
}
