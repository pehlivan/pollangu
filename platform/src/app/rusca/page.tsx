import { DilSayfasi, dilSayfasiMetadata } from "../_tanitim/DilSayfasi";

export const metadata = dilSayfasiMetadata("ru");

export default function Sayfa() {
  return <DilSayfasi kod="ru" />;
}
