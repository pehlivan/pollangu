import enTr from "../../../icerik/en-tr.json";
import trAr from "../../../icerik/tr-ar.json";
import trEn from "../../../icerik/tr-en.json";
import trDe from "../../../icerik/tr-de.json";
import trEs from "../../../icerik/tr-es.json";
import trFr from "../../../icerik/tr-fr.json";
import trIt from "../../../icerik/tr-it.json";
import trRu from "../../../icerik/tr-ru.json";
import { DersPaketiSema, type DersPaketi } from "./sema";

/** Yayındaki dil çiftleri. Admin paneli gelince içerik Firestore'dan gelecek; bu dosya başlangıç verisidir. */
export const PAKETLER: Record<string, DersPaketi> = {
  "tr>en": DersPaketiSema.parse(trEn),
  "tr>es": DersPaketiSema.parse(trEs),
  "tr>de": DersPaketiSema.parse(trDe),
  "tr>fr": DersPaketiSema.parse(trFr),
  "tr>it": DersPaketiSema.parse(trIt),
  "tr>ar": DersPaketiSema.parse(trAr),
  "tr>ru": DersPaketiSema.parse(trRu),
  // Ana dili İngilizce olanlar için Türkçe (scripts/en-tr-aktar.ts).
  "en>tr": DersPaketiSema.parse(enTr),
};

/** Uygulamanın açılışta sayfayla birlikte aldığı paket; öbürleri dil seçilince indirilir. */
export const VARSAYILAN_CIFT = "tr>en";
