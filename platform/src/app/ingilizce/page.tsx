import { DilSayfasi, dilSayfasiMetadata } from "../_tanitim/DilSayfasi";

export const metadata = dilSayfasiMetadata("en");

export default function Sayfa() {
  return <DilSayfasi kod="en" />;
}
