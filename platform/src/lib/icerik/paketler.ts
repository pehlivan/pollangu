import trEn from "../../../icerik/tr-en.json";
import trDe from "../../../icerik/tr-de.json";
import trEs from "../../../icerik/tr-es.json";
import { DersPaketiSema, type DersPaketi } from "./sema";

/** Yayındaki dil çiftleri. Admin paneli gelince içerik Firestore'dan gelecek; bu dosya başlangıç verisidir. */
export const PAKETLER: Record<string, DersPaketi> = {
  "tr>en": DersPaketiSema.parse(trEn),
  "tr>es": DersPaketiSema.parse(trEs),
  "tr>de": DersPaketiSema.parse(trDe),
};

/** Uygulamanın açılışta sayfayla birlikte aldığı paket; öbürleri dil seçilince indirilir. */
export const VARSAYILAN_CIFT = "tr>en";
