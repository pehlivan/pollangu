import trEn from "../../../icerik/kelimeler-tr-en.json";
import { KelimeSozluguSema, type KelimeSozlugu } from "./sozluk";

/** Dil çifti → kelime sözlüğü (scripts/kelime-uret.ts üretir). */
export const KELIME_SOZLUKLERI: Record<string, KelimeSozlugu> = {
  "tr>en": KelimeSozluguSema.parse(trEn),
};
