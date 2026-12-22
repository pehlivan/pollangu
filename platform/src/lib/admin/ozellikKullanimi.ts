import { CANLANDIRMA_BEDELI, type Harcama } from "@/lib/ogrenme/canlandirma";
import { calisilanGunler, sozDurumu, type BahceSozu } from "@/lib/ogrenme/bahceSozu";
import { HEPSI_BITI, type GorevKaydi } from "@/lib/ogrenme/gorevler";
import type { Ilerleme } from "@/lib/ogrenme/ilerleme";
import type { Anilar } from "@/lib/rozet/ani";
import type { Istat } from "@/lib/uygulama/istat";

/**
 * Yönetim paneli "Özellik kullanımı": oyunlaştırma parçalarını kaç kişinin kullandığı, yalnız
 * Firestore'da zaten duran kayıtlardan (yeni alan yok). Sonuç yalnız toplamdır; kimlik taşımaz.
 * Yalnız giriş yapmış kullanıcılar sayılır (misafirin verisi cihazında kalır).
 *
 * Bazı kayıtlar yalnız son durumu tutar (görev: son toplama günü; söz: süren söz; canlandırma:
 * son gün). Bunlarda önceki haftanın sayısı bir alt sınırdır: kullanıcı bu hafta yeniden
 * kullandıysa önceki haftaki kaydının üstüne yazılmıştır.
 */

export type KullaniciKaydi = {
  done?: Ilerleme["done"];
  istat?: Istat;
  rozet?: { y?: Record<string, number>; z?: BahceSozu; g?: GorevKaydi; a?: Anilar; h?: Harcama };
  sinav?: { z?: Record<string, { g?: number }> };
};

export type Pencere = { bas: number; bit: number };

export type HaftaKullanimi = {
  /** En az bir yaprak çalışan (doğru ya da gösterilen cevap) kullanıcı. */
  aktif: number;
  /** gorev: toplanan görev (son toplama günü); hepsi: üçünü de toplayıp bonusu alan. */
  gorev: { kullanici: number; gorev: number; hepsi: number };
  soz: { veren: number; tamamlanan: Record<"7" | "14" | "30", number> };
  canlandirma: { kullanim: number; gunes: number };
  ani: { kullanici: number; ani: number };
  /** Zorlandıklarım'a bu dönemde düşen ya da tekrar edilen girdiler (son dokunuş günü). */
  petek: { kullanici: number; girdi: number };
};

export type OzellikKullanimi = {
  bu: HaftaKullanimi;
  onceki: HaftaKullanimi;
  buPencere: Pencere;
  oncekiPencere: Pencere;
};

/** Ölçülemeyen parçalar ve nedenleri (rapor uydurmasın diye açıkça). */
export const OLCULEMEYENLER: { ad: string; neden: string }[] = [
  {
    ad: "Çeldirici Avı",
    neden:
      "Tur hiçbir yere kaydedilmiyor (XP, Hasat ve lige yazmıyor); yalnız takılınan Flower Zorlandıklarım'a düşüyor, o da Soru Turu'ndan ayırt edilemiyor.",
  },
  { ad: "Gölge lig kartı", neden: "Kart yalnız var olan XP'den hesaplanıyor; görüntülenmesi kaydedilmiyor." },
];

const icinde = (d: number | undefined, p: Pencere) => typeof d === "number" && d >= p.bas && d <= p.bit;
const tarihGun = (t: string) => {
  const n = Date.parse(`${t}T00:00:00Z`);
  return Number.isFinite(n) ? Math.round(n / 864e5) : undefined;
};
const bitSayisi = (n: number) => {
  let s = 0;
  for (let x = n; x > 0; x >>= 1) s += x & 1;
  return s;
};

export function haftaKullanimi(kayitlar: KullaniciKaydi[], p: Pencere, bugun: number): HaftaKullanimi {
  const h: HaftaKullanimi = {
    aktif: 0,
    gorev: { kullanici: 0, gorev: 0, hepsi: 0 },
    soz: { veren: 0, tamamlanan: { "7": 0, "14": 0, "30": 0 } },
    canlandirma: { kullanim: 0, gunes: 0 },
    ani: { kullanici: 0, ani: 0 },
    petek: { kullanici: 0, girdi: 0 },
  };
  for (const k of kayitlar) {
    const aktif = Object.entries(k.istat ?? {}).some(
      ([d, v]) => icinde(Number(d), p) && Object.values(v.b ?? {}).some((s) => s[0] + s[2] > 0),
    );
    if (aktif) h.aktif++;

    const g = k.rozet?.g;
    if (g && icinde(g.d, p) && g.a > 0) {
      h.gorev.kullanici++;
      h.gorev.gorev += bitSayisi(g.a & 7);
      if (g.a & HEPSI_BITI) h.gorev.hepsi++;
    }

    const z = k.rozet?.z;
    if (z) {
      if (icinde(z.b, p)) h.soz.veren++;
      const son = z.b + z.n - 1;
      if (icinde(son, p) && bugun > son) {
        const durum = sozDurumu(z, calisilanGunler({ done: k.done ?? {}, istat: k.istat, rozet: k.rozet }), bugun);
        if (durum.tamam) h.soz.tamamlanan[String(z.n) as "7" | "14" | "30"]++;
      }
    }

    const c = k.rozet?.h?.c;
    if (icinde(c, p)) {
      h.canlandirma.kullanim++;
      h.canlandirma.gunes += CANLANDIRMA_BEDELI;
    }

    const ani = Object.values(k.rozet?.a ?? {}).filter((v) => icinde(tarihGun(v.split("|")[0] ?? ""), p)).length;
    if (ani) {
      h.ani.kullanici++;
      h.ani.ani += ani;
    }

    const girdi = Object.values(k.sinav?.z ?? {}).filter((v) => icinde(v?.g, p)).length;
    if (girdi) {
      h.petek.kullanici++;
      h.petek.girdi += girdi;
    }
  }
  return h;
}

/** Son 7 gün (bugün dahil) ve ondan önceki 7 gün. */
export function ozellikKullanimi(kayitlar: KullaniciKaydi[], bugun: number): OzellikKullanimi {
  const buPencere = { bas: bugun - 6, bit: bugun };
  const oncekiPencere = { bas: bugun - 13, bit: bugun - 7 };
  return {
    bu: haftaKullanimi(kayitlar, buPencere, bugun),
    onceki: haftaKullanimi(kayitlar, oncekiPencere, bugun),
    buPencere,
    oncekiPencere,
  };
}
