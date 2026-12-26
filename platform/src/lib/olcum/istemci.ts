"use client";

import {
  calismaGunu,
  cicekSayisi,
  dilBasinaBirKez,
  kaynakDegeri,
  trGunu,
  utmOku,
  type Kaynak,
  type OlayAdi,
  type OlcumDurumu,
} from "./olcum";

/* Tarayıcı tarafı: olayı sunucuya iletir, bir kez sayılacakları cihazda hatırlar (bkz. olcum.ts). */

const DURUM = "pl-olcum";
const KAYNAK = "pl-kaynak";
/** Yönetim paneline giriş yapılan cihazda "1": bu cihazdan olay gönderilmez. */
const KAPALI = "pl-olcum-kapali";

/** Yönetim paneli açılınca çağrılır; bu cihaz bundan sonra huniye sayılmaz. */
export function olcumuBuCihazdaKapat() {
  try {
    localStorage.setItem(KAPALI, "1");
  } catch {
    // depolama kapalı: yapacak bir şey yok
  }
}

function olcumKapaliMi() {
  try {
    return localStorage.getItem(KAPALI) === "1";
  } catch {
    return false;
  }
}

function oku(): OlcumDurumu {
  try {
    return JSON.parse(localStorage.getItem(DURUM) ?? "{}") as OlcumDurumu;
  } catch {
    return {};
  }
}
function yaz(d: OlcumDurumu) {
  try {
    localStorage.setItem(DURUM, JSON.stringify(d));
  } catch {
    // depolama kapalı: bir kez sayılacak olaylar yeniden sayılabilir, sorun değil
  }
}

/** Olayı sunucuya gönderir (sayfa kapanırken de gitsin diye sendBeacon). Hata sessizce yutulur. */
export function olayGonder(ad: OlayAdi, deger = "") {
  if (olcumKapaliMi()) return;
  try {
    const govde = JSON.stringify({ ad, deger, k: kaynakAdi() });
    if (navigator.sendBeacon?.("/api/olay", new Blob([govde], { type: "application/json" }))) return;
    void fetch("/api/olay", {
      method: "POST",
      body: govde,
      headers: { "content-type": "application/json" },
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ölçüm hiçbir zaman uygulamayı bozmaz
  }
}

/** Bu cihazda yalnız bir kez gönderilir. */
export function birKez(ad: OlayAdi, deger = "") {
  const d = oku();
  if (d.b?.includes(ad)) return;
  yaz({ ...d, b: [...(d.b ?? []), ad] });
  olayGonder(ad, deger);
}

/** Bu cihazda bu dil için yalnız bir kez gönderilir (değer = dil). */
export function dilBasinaBir(ad: OlayAdi, dil: string) {
  const { durum, gonder } = dilBasinaBirKez(oku(), ad, dil);
  yaz(durum);
  if (gonder) olayGonder(ad, dil);
}

/** Bugün çalışıldı (D1 dönüşü için). */
export function calistiBugun() {
  const { durum, olay } = calismaGunu(oku(), trGunu(new Date()));
  yaz(durum);
  if (olay) olayGonder("ertesi_gun_dondu");
}

/** Etkin dilde tamamlanmış çiçek sayısı (yeni bitenler sayılır). */
export function cicekleriGor(dil: string, sayi: number) {
  const once = oku();
  const { durum, yeni, ilk } = cicekSayisi(once, dil, sayi);
  if (durum !== once) yaz(durum);
  if (ilk) olayGonder("ilk_cicek_bitti", dil);
  for (let i = 0; i < yeni; i++) olayGonder("cicek_bitti", dil);
}

/** İlk ziyarette adresteki UTM değerleri saklanır (ilk dokunuş; sonradan değişmez). */
export function kaynagiKaydet(adres: string) {
  try {
    if (localStorage.getItem(KAYNAK)) return;
    const k = utmOku(adres);
    if (k) localStorage.setItem(KAYNAK, JSON.stringify(k));
  } catch {
    // depolama kapalı
  }
}

/** Huni kırılımı için yalnız utm_source; yoksa boş (sunucu "yok" sayar). */
function kaynakAdi(): string {
  try {
    const ham = localStorage.getItem(KAYNAK);
    return ham ? ((JSON.parse(ham) as Kaynak).s ?? "") : "";
  } catch {
    return "";
  }
}

/** Kayıt olayına eklenecek kaynak: "kaynak/ortam/kampanya" ya da "yok". */
export function kaynakDegeriOku(): string {
  try {
    const ham = localStorage.getItem(KAYNAK);
    return kaynakDegeri(ham ? (JSON.parse(ham) as Kaynak) : null);
  } catch {
    return "yok";
  }
}
