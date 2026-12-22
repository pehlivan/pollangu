import enTr from "../../../icerik/kelimeler-en-tr.json";
import trAr from "../../../icerik/kelimeler-tr-ar.json";
import trEn from "../../../icerik/kelimeler-tr-en.json";
import trDe from "../../../icerik/kelimeler-tr-de.json";
import trEs from "../../../icerik/kelimeler-tr-es.json";
import trFr from "../../../icerik/kelimeler-tr-fr.json";
import trIt from "../../../icerik/kelimeler-tr-it.json";
import trRu from "../../../icerik/kelimeler-tr-ru.json";
import { KelimeSozluguSema, type KelimeSozlugu } from "./sozluk";

/** Dil çifti → kelime sözlüğü (İngilizce: scripts/kelime-uret.ts, öbürleri: scripts/kelime-liste.ts). */
export const KELIME_SOZLUKLERI: Record<string, KelimeSozlugu> = {
  "tr>en": KelimeSozluguSema.parse(trEn),
  "tr>es": KelimeSozluguSema.parse(trEs),
  "tr>de": KelimeSozluguSema.parse(trDe),
  "tr>fr": KelimeSozluguSema.parse(trFr),
  "tr>it": KelimeSozluguSema.parse(trIt),
  "tr>ar": KelimeSozluguSema.parse(trAr),
  "tr>ru": KelimeSozluguSema.parse(trRu),
  "en>tr": KelimeSozluguSema.parse(enTr),
};
