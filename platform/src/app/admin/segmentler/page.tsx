import { redirect } from "next/navigation";

/** Segmentler Kullanıcılar sayfasına taşındı (filtre kartının altında); eski adres oraya gider. */
export default function SegmentlerSayfasi() {
  redirect("/admin/kullanicilar#segmentler");
}
