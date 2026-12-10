import trEn from "../../../icerik/tr-en.json";
import { DersPaketiSema, type DersPaketi } from "./sema";

/** Yayındaki dil çiftleri. Admin paneli gelince içerik Firestore'dan gelecek; bu dosya başlangıç verisidir. */
export const PAKETLER: Record<string, DersPaketi> = {
  "tr>en": DersPaketiSema.parse(trEn),
};
