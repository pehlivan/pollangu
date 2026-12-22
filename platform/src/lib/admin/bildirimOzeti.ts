/**
 * Yönetim paneli "Bildirimler" sayfası: kimler web push bildirimlerini açmış, kimler açmamış.
 * Saf hesaplama; veri `kullaniciVerisi()` (Auth + users) ve `bildirimKayitlari()`'ndan gelir.
 */
import type { BildirimKaydi } from "@/lib/bildirim/bildirim";
import type { KullaniciOzeti } from "./ozet";
import { gunNoTz, tarihGun } from "./zaman";

export type BildirimSatiri = {
  uid: string;
  ad: string | null;
  eposta: string | null;
  sonAktifGun: number | null;
  seri: number;
  cicek: number;
  /** Açık olanlarda: cihaz sayısı, ilk açılış (ms), son akşam/sabah bildirimi günü. */
  cihaz: number;
  acilis: number | null;
  sonHatirlatma: string | null;
  sonSabah: string | null;
};

export type BildirimOzeti = {
  /** Hesabı olan (Auth) kullanıcılar: bildirim yalnız girişliye açılabilir. */
  hesap: number;
  acik: number;
  kapali: number;
  /** acik / hesap (hesap yoksa null). */
  oran: number | null;
  cihaz: number;
  /** Son 7 günde (bugün dahil) çalışmış hesaplar arasında açık/kapalı: hatırlatmayı en çok kaçıranlar. */
  aktif7: { acik: number; kapali: number };
  /** Son 7 günde en az bir akşam hatırlatması almış kişi. */
  hatirlatma7: number;
  /** Son 7 günde bildirimi açan kişi (ilk cihaz açılışı). */
  yeni7: number;
  acikListe: BildirimSatiri[];
  kapaliListe: BildirimSatiri[];
};

export function bildirimOzeti(
  kullanicilar: KullaniciOzeti[],
  kayitlar: Map<string, BildirimKaydi>,
  bugun: number,
): BildirimOzeti {
  const yediGunOnce = bugun - 6;
  const acikListe: BildirimSatiri[] = [];
  const kapaliListe: BildirimSatiri[] = [];
  let cihaz = 0;
  const aktif7 = { acik: 0, kapali: 0 };
  let hatirlatma7 = 0;
  let yeni7 = 0;
  for (const u of kullanicilar) {
    const k = kayitlar.get(u.uid);
    const acik = !!k && k.cihaz > 0;
    const satir: BildirimSatiri = {
      uid: u.uid,
      ad: u.ad,
      eposta: u.eposta,
      sonAktifGun: u.sonAktifGun,
      seri: u.seri,
      cicek: u.cicek,
      cihaz: acik ? k.cihaz : 0,
      acilis: acik ? k.ilk : null,
      sonHatirlatma: k?.durum.h ?? null,
      sonSabah: k?.durum.o ?? null,
    };
    const yakinAktif = u.sonAktifGun !== null && u.sonAktifGun >= yediGunOnce;
    if (acik) {
      acikListe.push(satir);
      cihaz += k.cihaz;
      if (yakinAktif) aktif7.acik++;
      if (k.ilk !== null && gunNoTz(k.ilk) >= yediGunOnce) yeni7++;
    } else {
      kapaliListe.push(satir);
      if (yakinAktif) aktif7.kapali++;
    }
    const h = tarihGun(k?.durum.h);
    if (h !== null && h >= yediGunOnce && h <= bugun) hatirlatma7++;
  }
  const sirala = (a: BildirimSatiri, b: BildirimSatiri) =>
    (b.sonAktifGun ?? -1) - (a.sonAktifGun ?? -1) ||
    (a.ad ?? a.eposta ?? "").localeCompare(b.ad ?? b.eposta ?? "", "tr");
  acikListe.sort(sirala);
  kapaliListe.sort(sirala);
  return {
    hesap: kullanicilar.length,
    acik: acikListe.length,
    kapali: kapaliListe.length,
    oran: kullanicilar.length ? acikListe.length / kullanicilar.length : null,
    cihaz,
    aktif7,
    hatirlatma7,
    yeni7,
    acikListe,
    kapaliListe,
  };
}
