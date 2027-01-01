"use client";

import { useSyncExternalStore } from "react";
import { gunDizesi, seriGuncelle } from "@/lib/ogrenme/ilerleme";
import { bugunkuXpEkle, gunNo } from "@/lib/ogrenme/gunluk";
import type { DocumentReference } from "firebase/firestore";
import { istemciBelirteci } from "@/app/giris/eylemler";
import {
  DEPO_ANAHTARI,
  SAHIP_ANAHTARI,
  birlesecekYerel,
  bosKayit,
  bulutBelgesi,
  kayitBirlestir,
  kayitCoz,
  kayitOku,
  type Kayit,
} from "@/lib/uygulama/kayit";
import { istatBirlestir, istatCoz, istatEkle, type SayacAdi } from "@/lib/uygulama/istat";
import type { Beceri } from "@/lib/uygulama/kayit";
import { sifirlanmisKayit } from "@/lib/uygulama/ormanTesti";
import { xpUygula } from "@/lib/uygulama/beceri";
import { bahceBirlestir, bahceCoz, cicekleriEkle, girisGuncelle, type Durum } from "@/lib/kelime/bahce";
import { cevapla, durumaGoreZamanla } from "@/lib/kelime/tekrar";
import type { KelimeSozlugu } from "@/lib/kelime/sozluk";
import { ligAyarCoz, type HaftaSirasi, type LigAyari } from "@/lib/lig/lig";
import { donemOzeti, type Donem } from "@/lib/rozet/ozet";
import { isoHafta } from "@/lib/rozet/rozet";
import { aniEkle, cicekAniAnahtari, rozetAniAnahtari } from "@/lib/rozet/ani";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { dersSonuRozetleri, haftalikRozetler, rozetKaydiBirlestir, rozetKaydiCoz } from "@/lib/rozet/rozetKaydi";
import { sozVerilebilir, type SozSuresi } from "@/lib/ogrenme/bahceSozu";
import { gorevOdulunuAl } from "@/lib/ogrenme/gorevler";
import { canlandir } from "@/lib/ogrenme/canlandirma";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { sinavBirlestir, sinavCoz, ydsFlowerBittiMi, type SinavIlerlemesi } from "@/lib/sinav/ilerleme";
import {
  parcaGuncelle,
  toeflBirlestir,
  toeflCoz,
  type ParcaDurumu,
  type ToeflIlerlemesi,
} from "@/lib/sinav/toeflIlerleme";
import {
  ieltsBirlestir,
  ieltsCoz,
  sahneGuncelle,
  type IeltsIlerlemesi,
  type IeltsTemel,
  type IeltsTuru,
  type SahneDurumu,
} from "@/lib/sinav/ieltsIlerleme";
import {
  zorlukCevap,
  zorlukCikar,
  zorlukDoldur,
  zorlukYeniHata,
  type Defter,
  type ZorlukNedeni,
} from "@/lib/sinav/defter";
import type { YdsVerisi } from "@/lib/sinav/yds";
import type { KalipIskeleti } from "@/lib/icerik/sema";
import {
  TAM_BONUSU,
  bonusIsaretle,
  cicekDurumu,
  sonucYaz,
  type CumleSonucu,
  type PuanSecenegi,
} from "@/lib/ogrenme/cicekPuani";

/**
 * Misafir modu deposu: durum localStorage'da tutulur, Firebase gerekmez.
 * Sunucuda (ön işleme) kayıt yoktur (`null`); istemci yüklenince okunur.
 */
let kayit: Kayit | null = null;
const dinleyiciler = new Set<() => void>();

function oku(): Kayit {
  if (kayit === null) {
    try {
      kayit = kayitOku(localStorage.getItem(DEPO_ANAHTARI));
    } catch {
      kayit = bosKayit();
    }
  }
  return kayit;
}

function yaz(yeni: Kayit | null) {
  kayit = yeni ?? bosKayit();
  try {
    if (yeni) localStorage.setItem(DEPO_ANAHTARI, JSON.stringify(yeni));
    else localStorage.removeItem(DEPO_ANAHTARI);
  } catch {
    /* gizli sekme / kota: oturum içinde çalışmaya devam et */
  }
  dinleyiciler.forEach((f) => f());
}

function abone(f: () => void) {
  dinleyiciler.add(f);
  const baskaSekme = (e: StorageEvent) => {
    if (e.key !== DEPO_ANAHTARI) return;
    kayit = kayitOku(e.newValue);
    f();
  };
  addEventListener("storage", baskaSekme);
  return () => {
    dinleyiciler.delete(f);
    removeEventListener("storage", baskaSekme);
  };
}

/** Kayıt; sunucuda ve ilk hidrasyonda `null`. */
export const useKayit = (): Kayit | null => useSyncExternalStore(abone, oku, () => null);

/** Kaydı değiştirir ve saklar. */
export const guncelle = (f: (k: Kayit) => Kayit) => yaz(f(oku()));

/** Doğru cevap: cümleyi tamamlandı say (değer: sulandığı gün), +XP, günlük seri. */
export const dogruCevap = (anahtar: string, xp: number) =>
  guncelle((k) => ({
    ...k,
    xp: xpUygula(k.xp, xp),
    done: { ...k.done, [anahtar]: gunNo(new Date()) },
    bugun: bugunkuXpEkle(k.bugun, xp, gunDizesi(new Date())),
    streak: seriGuncelle(k.streak, new Date()),
  }));

/**
 * Yanlış cevap cezası: toplam XP ve bugünkü XP düşer (sıfırın altına inmez).
 * Günlük sulama serisine ve tamamlanan yapraklara dokunmaz.
 */
export const xpDus = (ceza: number) =>
  guncelle((k) => ({
    ...k,
    xp: xpUygula(k.xp, -ceza),
    bugun: bugunkuXpEkle(k.bugun, -ceza, gunDizesi(new Date())),
  }));

/**
 * "4 yaprak" kuralı: cümlenin bu becerideki sonucunu çiçek puanına yazar (yalnız iyileşirse).
 * Çiçek bununla ilk kez tam açtıysa (%90+) bir kez +20 XP verir ve verilen bonusu döndürür.
 */
export function cicekSonucu(
  sv: number,
  kalip: KalipIskeleti,
  ogeIndeksi: number,
  beceri: Beceri,
  sonuc: CumleSonucu,
  secenek?: PuanSecenegi,
  /** O an çalışılan cümle: çiçek tam açarsa anı mührü olarak saklanır. */
  cumle?: string,
): number {
  let bonus = 0;
  guncelle((k) => {
    let puan = sonucYaz(k.puan, sv, kalip, ogeIndeksi, beceri, sonuc);
    if (puan === k.puan) return k;
    const d = cicekDurumu(puan, sv, kalip, secenek);
    if (!d.tam || d.bonusVerildi) return { ...k, puan };
    bonus = TAM_BONUSU;
    puan = bonusIsaretle(puan, sv, kalip);
    const bugun = gunDizesi(new Date());
    const dil = k.lang || "en";
    return {
      ...k,
      puan,
      xp: xpUygula(k.xp, bonus),
      bugun: bugunkuXpEkle(k.bugun, bonus, bugun),
      ...(cumle && ozellikAcik("aniMuhru")
        ? {
            rozet: {
              ...(k.rozet ?? { k: {} }),
              a: aniEkle(k.rozet?.a, cicekAniAnahtari(dil, cicekAnahtari(sv, kalip)), bugun, dil, cumle),
            },
          }
        : {}),
    };
  });
  return bonus;
}

/**
 * Beceri istatistiğini sayar (yönetici paneli için). Öğrenciye hiçbir şey göstermez,
 * öğrenme akışını değiştirmez; bozulursa sessizce geçer.
 */
export function beceriSay(seviye: number, beceri: Beceri, degisim: Partial<Record<SayacAdi, number>>, xp = 0) {
  try {
    guncelle((k) => ({ ...k, istat: istatEkle(k.istat, gunNo(new Date()), seviye, beceri, degisim, xp) }));
  } catch {
    /* istatistik hiçbir zaman öğrenmeyi bozmamalı */
  }
}

/** Tamamlanan çiçeklerin kelimelerini Kelime Bahçem'e ekler (kopya oluşmaz); değişiklik yoksa yazmaz. */
export function kelimeleriEkle(sozluk: Pick<KelimeSozlugu, "cicekler">, tamamlanan: { id: string; gun: number }[]) {
  const k = oku();
  const { bahce } = cicekleriEkle(k.kelime ?? {}, sozluk, tamamlanan);
  if (bahce !== k.kelime && bahce !== (k.kelime ?? null)) yaz({ ...k, kelime: bahce });
}

/** Favori ya da durum (Öğreniyorum / Öğrendim / Tekrar etmeliyim) değişikliği. */
export function kelimeIsaretle(id: string, degisim: { f?: boolean; d?: Durum }) {
  guncelle((k) => {
    const bahce = girisGuncelle(k.kelime ?? {}, id, degisim);
    const g = bahce[id];
    if (g && degisim.d) bahce[id] = durumaGoreZamanla(g, gunNo(new Date()));
    return { ...k, kelime: bahce };
  });
}

/** Tekrar cevabı: aralıklı tekrar zamanlamasını günceller. XP ve çiçek ilerlemesi değişmez. */
export function kelimeCevapla(id: string, dogru: boolean) {
  guncelle((k) => {
    const g = k.kelime?.[id];
    if (!g) return k;
    return { ...k, kelime: { ...k.kelime, [id]: cevapla(g, dogru, gunNo(new Date())) } };
  });
}

/** Avatar seçimi ya da "Sıralamada görünme" değişikliği. */
export function ligAyarla(degisim: LigAyari) {
  // g: false açıkça yazılır ki buluttaki eski "gizli" kalksın.
  guncelle((k) => ({ ...k, lig: { ...k.lig, ...degisim } }));
}

/**
 * YDS Bahçesi ilerlemesini değiştirir. Yalnız `sinav.yds` alanına dokunur: XP, seri, seviye,
 * "Açılan çiçek" ve lig (istatistik) değişmez.
 */
export const sinavGuncelle = (f: (s: SinavIlerlemesi) => SinavIlerlemesi) =>
  guncelle((k) => ({ ...k, sinav: { ...k.sinav, yds: f(k.sinav?.yds ?? {}) } }));

const bugunDizesi = () => gunDizesi(new Date());

/**
 * TOEFL Bahçesi ilerlemesini değiştirir. Yalnız `sinav.toefl` alanına dokunur: YDS, XP, seri, seviye,
 * "Açılan çiçek", lig ve Kelime Bahçem değişmez.
 */
export const toeflGuncelle = (f: (s: ToeflIlerlemesi) => ToeflIlerlemesi) =>
  guncelle((k) => ({ ...k, sinav: { ...k.sinav, toefl: f(k.sinav?.toefl ?? {}) } }));

/** TOEFL Flower'ında doğru yaprak (yalnız TOEFL ilerlemesine). */
export const toeflDogru = (anahtar: string) =>
  toeflGuncelle((s) => ({ ...s, d: { ...s.d, [anahtar]: gunNo(new Date()) }, t: bugunDizesi() }));

/** TOEFL Flower'ında cümlenin beceri sonucu (çiçek puanı); XP verilmez. */
export const toeflCicekSonucu = (
  sv: number,
  kalip: KalipIskeleti,
  ogeIndeksi: number,
  beceri: Beceri,
  sonuc: CumleSonucu,
) =>
  toeflGuncelle((s) => {
    const p = sonucYaz(s.p, sv, kalip, ogeIndeksi, beceri, sonuc);
    return p === s.p ? s : { ...s, p };
  });

/** TOEFL Parça durumu değişikliği (Oku/Dinle cevabı, görev, tur). */
export const toeflParca = (no: number, f: (p: ParcaDurumu) => ParcaDurumu) =>
  toeflGuncelle((s) => parcaGuncelle(s, no, f, bugunDizesi()));

/** TOEFL Petek Defteri: Zorlandıklarım'a girer. */
export const toeflZorluk = (ids: string[], k: ZorlukNedeni) =>
  toeflGuncelle((s) => zorlukYeniHata(s, ids, k, gunNo(new Date())));

/** TOEFL Zorlandıklarım tekrar kartı: "Hatırladım" / "Tekrar et". */
export const toeflZorlukCevap = (id: string, hatirladi: boolean) =>
  toeflGuncelle((s) => zorlukCevap(s, id, hatirladi, gunNo(new Date())));

/** TOEFL: "Öğrendim" (Zorlandıklarım'dan elle çıkar). */
export const toeflZorlukCikar = (id: string, k: ZorlukNedeni) =>
  toeflGuncelle((s) => zorlukCikar(s, id, k, gunNo(new Date())));

/**
 * IELTS Bahçesi ilerlemesini değiştirir. Yalnız `sinav.ielts` alanına dokunur: YDS, TOEFL, XP, seri, seviye,
 * "Açılan çiçek", lig ve Kelime Bahçem değişmez.
 */
export const ieltsGuncelle = (f: (s: IeltsIlerlemesi) => IeltsIlerlemesi) =>
  guncelle((k) => ({ ...k, sinav: { ...k.sinav, ielts: f(k.sinav?.ielts ?? {}) } }));

/** IELTS Flower'ında doğru yaprak (yalnız IELTS ilerlemesine). */
export const ieltsDogru = (anahtar: string) =>
  ieltsGuncelle((s) => ({ ...s, d: { ...s.d, [anahtar]: gunNo(new Date()) }, t: bugunDizesi() }));

/** IELTS Flower'ında cümlenin beceri sonucu (çiçek puanı); XP verilmez. */
export const ieltsCicekSonucu = (
  sv: number,
  kalip: KalipIskeleti,
  ogeIndeksi: number,
  beceri: Beceri,
  sonuc: CumleSonucu,
) =>
  ieltsGuncelle((s) => {
    const p = sonucYaz(s.p, sv, kalip, ogeIndeksi, beceri, sonuc);
    return p === s.p ? s : { ...s, p };
  });

/** IELTS Sahne durumu değişikliği (Oku/Dinle cevabı, görev, tur). */
export const ieltsSahne = (no: number, f: (p: SahneDurumu) => SahneDurumu) =>
  ieltsGuncelle((s) => sahneGuncelle(s, no, f, bugunDizesi()));

/** IELTS Petek Defteri: Zorlandıklarım'a girer. */
export const ieltsZorluk = (ids: string[], k: ZorlukNedeni) =>
  ieltsGuncelle((s) => zorlukYeniHata(s, ids, k, gunNo(new Date())));

/** IELTS Zorlandıklarım tekrar kartı: "Hatırladım" / "Tekrar et". */
export const ieltsZorlukCevap = (id: string, hatirladi: boolean) =>
  ieltsGuncelle((s) => zorlukCevap(s, id, hatirladi, gunNo(new Date())));

/** IELTS: "Öğrendim" (Zorlandıklarım'dan elle çıkar). */
export const ieltsZorlukCikar = (id: string, k: ZorlukNedeni) =>
  ieltsGuncelle((s) => zorlukCikar(s, id, k, gunNo(new Date())));

/**
 * IELTS Academic ilerlemesi (`sinav.ielts.academic`): GT alanlarına, YDS'ye, TOEFL'a, XP'ye, seriye ve Kelime
 * Bahçem'e dokunmaz.
 */
export const akademikGuncelle = (f: (a: IeltsTemel) => IeltsTemel) =>
  ieltsGuncelle((s) => ({ ...s, academic: f(s.academic ?? {}) }));

/** Academic Flower'ında doğru yaprak. */
export const akademikDogru = (anahtar: string) =>
  akademikGuncelle((s) => ({ ...s, d: { ...s.d, [anahtar]: gunNo(new Date()) }, t: bugunDizesi() }));

/** Academic Flower'ında cümlenin beceri sonucu (çiçek puanı); XP verilmez. */
export const akademikCicekSonucu = (
  sv: number,
  kalip: KalipIskeleti,
  ogeIndeksi: number,
  beceri: Beceri,
  sonuc: CumleSonucu,
) =>
  akademikGuncelle((s) => {
    const p = sonucYaz(s.p, sv, kalip, ogeIndeksi, beceri, sonuc);
    return p === s.p ? s : { ...s, p };
  });

/** Academic Dosya durumu değişikliği (Oku/Dinle cevabı, görev, turlar). */
export const akademikDosya = (no: number, f: (p: SahneDurumu) => SahneDurumu) =>
  akademikGuncelle((s) => sahneGuncelle(s, no, f, bugunDizesi()));

/** Academic Petek Defteri: Zorlandıklarım'a girer (`sinav.ielts.academic.z`). */
export const akademikZorluk = (ids: string[], k: ZorlukNedeni) =>
  akademikGuncelle((s) => zorlukYeniHata(s, ids, k, gunNo(new Date())));

/** Academic Zorlandıklarım tekrar kartı: "Hatırladım" / "Tekrar et". */
export const akademikZorlukCevap = (id: string, hatirladi: boolean) =>
  akademikGuncelle((s) => zorlukCevap(s, id, hatirladi, gunNo(new Date())));

/** Academic: "Öğrendim" (Zorlandıklarım'dan elle çıkar). */
export const akademikZorlukCikar = (id: string, k: ZorlukNedeni) =>
  akademikGuncelle((s) => zorlukCikar(s, id, k, gunNo(new Date())));

/** IELTS sekmesi (GT / Academic) seçimi; tür sorusunun cevabı da budur. */
export const ieltsTurSec = (tur: IeltsTuru) => ieltsGuncelle((s) => (s.tur === tur ? s : { ...s, tur }));

/** Sınav Flower'ında doğru yaprak: yalnız sınav ilerlemesine yazılır (XP, seri, "Açılan çiçek" değişmez). */
export const sinavDogru = (anahtar: string) =>
  sinavGuncelle((s) => ({ ...s, d: { ...s.d, [anahtar]: gunNo(new Date()) }, t: bugunDizesi() }));

/** Sınav Flower'ında cümlenin beceri sonucu (çiçek puanı); bonus XP verilmez. */
export const sinavCicekSonucu = (
  sv: number,
  kalip: KalipIskeleti,
  ogeIndeksi: number,
  beceri: Beceri,
  sonuc: CumleSonucu,
) =>
  sinavGuncelle((s) => {
    const p = sonucYaz(s.p, sv, kalip, ogeIndeksi, beceri, sonuc);
    return p === s.p ? s : { ...s, p };
  });

/**
 * Sınav Flower'ının bir turu bitti. Flower'ın bütün adımları (Öğren, Oku, Yaz) tamamsa Flower biter ve
 * Soru Turu açılır (`b`); değilse bir şey değişmez. En güncel kayıtla karar verilir; Flower bitti mi döner.
 */
export function sinavTurBitti(flowerNo: number, anahtar: string, n: number): boolean {
  sinavGuncelle((s) =>
    s.b?.[flowerNo] || !ydsFlowerBittiMi(s.p, anahtar, n)
      ? s
      : { ...s, b: { ...s.b, [flowerNo]: gunNo(new Date()) }, t: bugunDizesi() },
  );
  return oku().sinav?.yds?.b?.[flowerNo] !== undefined;
}

/** Petek Defteri: girdiler (yeniden) Zorlandıklarım'a girer (yeni hata ya da "Zorlandım" işareti). */
export const sinavZorluk = (ids: string[], k: ZorlukNedeni) =>
  sinavGuncelle((s) => zorlukYeniHata(s, ids, k, gunNo(new Date())));

/** Zorlandıklarım tekrar kartı: "Hatırladım" (2 kez art arda → listeden çıkar) ya da "Tekrar et". */
export const sinavZorlukCevap = (id: string, hatirladi: boolean) =>
  sinavGuncelle((s) => zorlukCevap(s, id, hatirladi, gunNo(new Date())));

/** "Öğrendim": girdiyi Zorlandıklarım'dan elle çıkarır. */
export const sinavZorlukCikar = (id: string, k: ZorlukNedeni) =>
  sinavGuncelle((s) => zorlukCikar(s, id, k, gunNo(new Date())));

/** İlerlemeden çıkan ama henüz yazılmamış otomatik zorlukları kaydeder (ilk görüldüğü gün). */
export const sinavZorlukDoldur = (v: YdsVerisi, d: Defter) =>
  sinavGuncelle((s) => zorlukDoldur(s, v, d, gunNo(new Date())));

/** Bu cihazdaki tüm ilerlemeyi siler; yalnız "Ormana gir" testi yapılan kurslar kalır (test geri gelmez). */
export const sifirla = () => yaz(sifirlanmisKayit(oku()));

/** Yedekten yüklenen kaydı olduğu gibi yazar. */
export const kayitYaz = (k: Kayit) => yaz(k);

/** Açık bulut bağlantısının bekleyen yazmalarını bitiren işlev (çıkıştan önce çağrılır). */
let aktifBosalt: (() => Promise<void>) | null = null;

const sahipOku = () => {
  try {
    return localStorage.getItem(SAHIP_ANAHTARI);
  } catch {
    return null;
  }
};
const sahipYaz = (uid: string | null) => {
  try {
    if (uid) localStorage.setItem(SAHIP_ANAHTARI, uid);
    else localStorage.removeItem(SAHIP_ANAHTARI);
  } catch {
    /* depolama kapalı */
  }
};

/**
 * Çıkıştan önce: bekleyen ilerlemeyi hesaba yazar (en çok 4 sn bekler), sonra bu cihazdaki
 * hesap verisini siler. Böylece çıkıştan sonra misafir ya da başka bir hesap önceki
 * kullanıcının profilini/ilerlemesini görmez; ilerleme hesapta durur, girişte geri gelir.
 */
export async function cikisaHazirla(): Promise<void> {
  // Bu cihaz çıkıştan sonra önceki hesabın bildirimlerini almasın (en çok 4 sn beklenir).
  await Promise.race([
    import("./bildirim").then((b) => b.cikistaBildirimKapat()).catch(() => {}),
    new Promise((r) => setTimeout(r, 4000)),
  ]);
  const bosalt = aktifBosalt;
  if (bosalt) await Promise.race([bosalt().catch(() => {}), new Promise((r) => setTimeout(r, 4000))]);
  aktifBosalt = null;
  if (sahipOku()) {
    sahipYaz(null);
    yaz(null);
  }
}

/** Bulut eşitlemesinin durumu (profilde gösterilir). */
export type BulutDurumu = "baglaniyor" | "hazir" | "hata";

/**
 * Girişli kullanıcının ilerlemesini Firestore `users/{uid}` ile eşitler:
 * açılışta bulut + yerel birleşir ve hemen yazılır (misafir ilerlemesi hesaba taşınır),
 * sonra her değişiklik 4 sn sonra, sekme gizlenince/kapanınca hemen yazılır.
 * Döndürdüğü işlev eşitlemeyi durdurur (bekleyen yazmayı da gönderir).
 */
/** Rozet belgesinin sonradan eklenen alanları, en yeniden eskiye: kural yayında değilse sırayla atılır. */
const ROZET_KATMANLARI = [["h"], ["a"], ["z", "g"]];

export function bulutaBaglan(uid: string, durum: (d: BulutDurumu) => void): () => void {
  let bitti = false;
  let zamanlayici: ReturnType<typeof setTimeout> | null = null;
  let hazir = false;
  let yazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let istatYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonIstat = "";
  let kelimeYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonKelime = "";
  let ligYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonLig = "";
  let rozetYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonRozet = "";
  let sinavYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonSinav = "";
  let sinavZsiz = false;
  // TOEFL Bahçesi ayrı belgede. Kural yayında değilse okuma da reddedilir, yazıcı kurulmaz: ilerleme yerelde kalır.
  let toeflYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonToefl = "";
  // IELTS Bahçesi de ayrı belgede, aynı kuralla (kural yayında değilse ilerleme yerelde kalır).
  let ieltsYazici: ((veri: Record<string, unknown>) => Promise<void>) | null = null;
  let sonIelts = "";
  /** Rozet belgesinde gönderilmeyen yeni alan katmanı (0: hepsi gider; kural yayında değilse artar). */
  let rozetKatman = 0;

  /** Değişenleri yazar; dönen söz tüm yazmalar bitince çözülür. */
  const gonder = (): Promise<void> => {
    if (zamanlayici) clearTimeout(zamanlayici);
    zamanlayici = null;
    if (!hazir || !yazici) return Promise.resolve();
    const yazmalar: Promise<unknown>[] = [yazici(bulutBelgesi(oku())).catch(() => durum("hata"))];
    // İstatistik ayrı belgede: yazılamazsa (ör. kural henüz yayında değil) ilerleme etkilenmez.
    const istat = JSON.stringify(oku().istat ?? {});
    if (istatYazici && istat !== sonIstat && istat !== "{}") {
      sonIstat = istat;
      yazmalar.push(
        istatYazici({ g: JSON.parse(istat) }).catch(() => {
          sonIstat = "";
        }),
      );
    }
    // Kelime Bahçem de ayrı belgede; kural yayında değilse yerelde kalır, ilerleme etkilenmez.
    const kelime = JSON.stringify(oku().kelime ?? {});
    if (kelimeYazici && kelime !== sonKelime && kelime !== "{}") {
      sonKelime = kelime;
      yazmalar.push(
        kelimeYazici({ k: JSON.parse(kelime) }).catch(() => {
          sonKelime = "";
        }),
      );
    }
    // Lig ayarı (avatar, gizlilik) da ayrı belgede; kural yayında değilse yalnız yerelde kalır.
    const lig = JSON.stringify(oku().lig ?? {});
    if (ligYazici && lig !== sonLig && lig !== "{}") {
      sonLig = lig;
      yazmalar.push(
        ligYazici(JSON.parse(lig)).catch(() => {
          sonLig = "";
        }),
      );
    }
    // Rozetler de ayrı belgede; kural yayında değilse yalnız yerelde kalır.
    const rozet = JSON.stringify(oku().rozet ?? {});
    if (rozetYazici && rozet !== sonRozet && rozet !== "{}") {
      sonRozet = rozet;
      // Yeni alanları tanımayan eski kural bütün belgeyi reddeder: önce `h` (harcanan güneş), sonra `a` (anı
      // mührü), sonra `z` (Bahçe sözü) ve `g` (görev işareti) olmadan yeniden dene; bu oturumda o alanları göndermeyi bırak
      // (yerelde kalır, uygulama çalışır).
      const veri = JSON.parse(rozet) as Record<string, unknown>;
      const katmanli = (n: number) => {
        const atilan = ROZET_KATMANLARI.slice(0, n).flat();
        return Object.fromEntries(Object.entries(veri).filter(([k]) => !atilan.includes(k)));
      };
      const yaz = rozetYazici;
      const dene = (n: number): Promise<void> =>
        yaz(katmanli(n)).then(
          () => {
            rozetKatman = n;
          },
          (e) => {
            const sonraki = ROZET_KATMANLARI.findIndex((c, i) => i >= n && c.some((k) => k in veri));
            if (sonraki < 0) throw e;
            return dene(sonraki + 1);
          },
        );
      yazmalar.push(
        dene(rozetKatman).catch(() => {
          sonRozet = "";
        }),
      );
    }
    // Sınav (YDS) ilerlemesi de ayrı belgede; kural yayında değilse yalnız yerelde kalır.
    const sinav = JSON.stringify(oku().sinav?.yds ?? {});
    if (sinavYazici && sinav !== sonSinav && sinav !== "{}") {
      sonSinav = sinav;
      // `z` (Zorlandıklarım) alanını tanımayan eski kural bütün belgeyi reddeder: o zaman z'siz
      // yeniden dene ve bu oturumda z'yi buluta gönderme (z yerelde kalır, uygulama çalışmayı sürdürür).
      const veri = JSON.parse(sinav) as Record<string, unknown>;
      const zsiz = () => {
        const { z: _z, ...geri } = veri;
        void _z;
        return geri;
      };
      const yaz = sinavYazici;
      yazmalar.push(
        (sinavZsiz ? yaz(zsiz()) : yaz(veri))
          .catch((e) => {
            if (sinavZsiz || !("z" in veri)) throw e;
            sinavZsiz = true;
            return yaz(zsiz());
          })
          .catch(() => {
            sonSinav = "";
          }),
      );
    }
    const toefl = JSON.stringify(oku().sinav?.toefl ?? {});
    if (toeflYazici && toefl !== sonToefl && toefl !== "{}") {
      sonToefl = toefl;
      yazmalar.push(
        toeflYazici(JSON.parse(toefl) as Record<string, unknown>).catch(() => {
          // Reddedilirse (ör. kural henüz yayında değil) bu oturumda bir daha denenmez; uygulama sürer.
          toeflYazici = null;
        }),
      );
    }
    const ielts = JSON.stringify(oku().sinav?.ielts ?? {});
    if (ieltsYazici && ielts !== sonIelts && ielts !== "{}") {
      sonIelts = ielts;
      yazmalar.push(
        ieltsYazici(JSON.parse(ielts) as Record<string, unknown>).catch(() => {
          ieltsYazici = null;
        }),
      );
    }
    return Promise.all(yazmalar).then(() => {});
  };
  const degisti = () => {
    if (!hazir || bitti) return;
    if (zamanlayici) clearTimeout(zamanlayici);
    zamanlayici = setTimeout(gonder, 4000);
  };
  const gizlendi = () => {
    if (document.visibilityState === "hidden") void gonder();
  };

  durum("baglaniyor");
  (async () => {
    // Firebase yalnızca girişli kullanıcıda yüklenir; misafir modu onsuz açılır.
    const [{ doc, getDoc, setDoc }, { signInWithCustomToken }, { firebaseAuth, firebaseDb }] = await Promise.all([
      import("firebase/firestore"),
      import("firebase/auth"),
      import("@/lib/firebase/istemci"),
    ]);
    const belge: DocumentReference = doc(firebaseDb(), "users", uid);
    yazici = (veri) => setDoc(belge, veri);
    const auth = firebaseAuth();
    await auth.authStateReady();
    if (auth.currentUser?.uid !== uid) {
      const belirtec = await istemciBelirteci();
      if (!belirtec) throw new Error("belirtec-yok");
      await signInWithCustomToken(auth, belirtec);
    }
    const anlik = await getDoc(belge);
    if (bitti) return;
    const bulut = anlik.exists() ? kayitCoz(anlik.data()) : null;
    const istatBelge = doc(firebaseDb(), "users", uid, "istat", "gunluk");
    const bulutIstat = await getDoc(istatBelge)
      .then((a) => (a.exists() ? istatCoz(a.data().g) : {}))
      .catch(() => null);
    const kelimeBelge = doc(firebaseDb(), "users", uid, "kelime", "bahce");
    const bulutKelime = await getDoc(kelimeBelge)
      .then((a) => (a.exists() ? bahceCoz(a.data().k) : {}))
      .catch(() => null);
    const ligBelge = doc(firebaseDb(), "users", uid, "lig", "ayar");
    const bulutLig = await getDoc(ligBelge)
      .then((a) => (a.exists() ? ligAyarCoz(a.data()) : {}))
      .catch(() => null);
    const rozetBelge = doc(firebaseDb(), "users", uid, "rozet", "kayit");
    const bulutRozet = await getDoc(rozetBelge)
      .then((a) => (a.exists() ? rozetKaydiCoz(a.data()) : { k: {} }))
      .catch(() => null);
    const sinavBelge = doc(firebaseDb(), "users", uid, "sinav", "yds");
    const bulutSinav = await getDoc(sinavBelge)
      .then((a) => (a.exists() ? sinavCoz(a.data()) : {}))
      .catch(() => null);
    const toeflBelge = doc(firebaseDb(), "users", uid, "sinav", "toefl");
    const bulutToefl = await getDoc(toeflBelge)
      .then((a) => (a.exists() ? toeflCoz(a.data()) : {}))
      .catch(() => null);
    const ieltsBelge = doc(firebaseDb(), "users", uid, "sinav", "ielts");
    const bulutIelts = await getDoc(ieltsBelge)
      .then((a) => (a.exists() ? ieltsCoz(a.data()) : {}))
      .catch(() => null);
    if (bitti) return;
    if (bulutIelts) ieltsYazici = (veri) => setDoc(ieltsBelge, veri);
    if (bulutToefl) toeflYazici = (veri) => setDoc(toeflBelge, veri);
    if (bulutSinav) sinavYazici = (veri) => setDoc(sinavBelge, veri);
    if (bulutRozet) rozetYazici = (veri) => setDoc(rozetBelge, veri);
    if (bulutLig) ligYazici = (veri) => setDoc(ligBelge, veri);
    if (bulutIstat) istatYazici = (veri) => setDoc(istatBelge, veri);
    if (bulutKelime) kelimeYazici = (veri) => setDoc(kelimeBelge, veri);
    // Bu cihazdaki kayıt başka bir hesaba aitse hiç karıştırılmaz: yalnız bu hesabın bulut kaydı gelir.
    const yerel = birlesecekYerel(oku(), sahipOku(), uid) ?? bosKayit();
    const birlesik = kayitBirlestir(yerel, bulut);
    if (bulutIstat) birlesik.istat = istatBirlestir(yerel.istat, bulutIstat);
    // Misafirken toplanan kelimeler hesaptakilerle birleşir; hiçbir kelime kaybolmaz.
    if (bulutKelime) birlesik.kelime = bahceBirlestir(yerel.kelime, bulutKelime);
    // Bu cihazda avatar seçilmediyse hesaptaki avatar/gizlilik gelir; seçildiyse bu cihazınki yazılır.
    if (bulutRozet) birlesik.rozet = rozetKaydiBirlestir(yerel.rozet, bulutRozet);
    if (bulutSinav && Object.keys(bulutSinav).length) {
      const yds = sinavBirlestir(yerel.sinav?.yds ?? {}, bulutSinav);
      birlesik.sinav = { ...birlesik.sinav, yds };
    }
    if (bulutToefl && Object.keys(bulutToefl).length) {
      const toefl = toeflBirlestir(yerel.sinav?.toefl ?? {}, bulutToefl);
      birlesik.sinav = { ...birlesik.sinav, toefl };
    }
    if (bulutIelts && Object.keys(bulutIelts).length) {
      const ielts = ieltsBirlestir(yerel.sinav?.ielts ?? {}, bulutIelts);
      birlesik.sinav = { ...birlesik.sinav, ielts };
    }
    if (bulutLig && Object.keys(bulutLig).length && !yerel.lig?.a) birlesik.lig = { ...yerel.lig, ...bulutLig };
    sahipYaz(uid);
    yaz(birlesik);
    hazir = true;
    void gonder();
    durum("hazir");
  })().catch(() => !bitti && durum("hata"));

  const sayfaKapandi = () => void gonder();
  dinleyiciler.add(degisti);
  document.addEventListener("visibilitychange", gizlendi);
  addEventListener("pagehide", sayfaKapandi);
  aktifBosalt = gonder;
  return () => {
    void gonder();
    if (aktifBosalt === gonder) aktifBosalt = null;
    bitti = true;
    dinleyiciler.delete(degisti);
    document.removeEventListener("visibilitychange", gizlendi);
    removeEventListener("pagehide", sayfaKapandi);
  };
}

/* ---- Rozetler: kazanılınca kutlama sırasına girer (Uygulama ekranın üstünde sırayla gösterir). ---- */
let kutlamaSirasi: string[] = [];
const kutlamaDinleyicileri = new Set<() => void>();
const kutlamaYayinla = (yeni: string[]) => {
  kutlamaSirasi = yeni;
  kutlamaDinleyicileri.forEach((f) => f());
};
const kutlamaAbone = (f: () => void) => {
  kutlamaDinleyicileri.add(f);
  return () => kutlamaDinleyicileri.delete(f);
};
const BOS: string[] = [];
/** Kutlanmayı bekleyen rozetler (kimlik, kademe @n ile). */
export const useKutlamalar = () =>
  useSyncExternalStore(
    kutlamaAbone,
    () => kutlamaSirasi,
    () => BOS,
  );
/** İlk kutlamayı kapatır (sıradaki gösterilir). */
export const kutlamaKapat = () => kutlamaYayinla(kutlamaSirasi.slice(1));

/**
 * Ders sonu: rozetleri denetler, yenileri kaydedip kutlama sırasına ekler. `cumle`: dersin son cümlesi;
 * yeni kazanılan her rozete anı mührü olarak yazılır.
 */
export function dersSonuRozetDenetle(paket: PaketIskeleti, secenek?: PuanSecenegi, cumle?: string) {
  let yeniler: string[] = [];
  guncelle((k) => {
    const simdi = new Date();
    const r = dersSonuRozetleri(k, paket, simdi, secenek);
    yeniler = r.yeniler;
    let kayit = r.kayit;
    if (cumle && yeniler.length && ozellikAcik("aniMuhru")) {
      const dil = k.lang || "en";
      let a = kayit.a;
      for (const id of yeniler) a = aniEkle(a, rozetAniAnahtari(id), gunDizesi(simdi), dil, cumle);
      kayit = { ...kayit, a };
    }
    return { ...k, rozet: kayit };
  });
  if (yeniler.length) kutlamaYayinla([...kutlamaSirasi, ...yeniler]);
}

/**
 * Haftanın ilk açılışı: geçen haftanın rozetleri (Tam Hafta, lig rozetleri). `lig`: girişliyse
 * sunucunun geçmiş sıraları (misafirde boş); `null` sunucu hatasıdır, denetim sonraki açılışa kalır.
 */
export function haftalikRozetDenetle(lig?: HaftaSirasi[] | null) {
  const k = oku();
  const r = haftalikRozetler(k, new Date(), lig);
  if (r.kayit === k.rozet) return;
  guncelle((x) => ({ ...x, rozet: r.kayit }));
  if (r.yeniler.length) kutlamaYayinla([...kutlamaSirasi, ...r.yeniler]);
}

/**
 * Nazik canlandırma: 50 güneşle dünü kapatır (seri sürer). Toplam XP değişmez; harcanan sayacı artar.
 * Şartlar tutmazsa (bakiye, haftalık hak, dondurma) hiçbir şey yapmaz. Yapıldıysa true döner.
 */
export function seriyiCanlandir(): boolean {
  let oldu = false;
  guncelle((k) => {
    const simdi = new Date();
    const r = canlandir(k.streak, k.xp, k.rozet?.h, gunDizesi(simdi), gunNo(simdi));
    if (!r) return k;
    oldu = true;
    return { ...k, streak: r.streak, rozet: { ...(k.rozet ?? { k: {} }), h: r.h } };
  });
  return oldu;
}

/** Bahçe sözü verir (bugün başlar). Süren söz bitmeden yenisi verilmez. */
export function sozVer(n: SozSuresi) {
  const bugun = gunNo(new Date());
  guncelle((k) =>
    sozVerilebilir(k.rozet?.z, bugun) ? { ...k, rozet: { ...(k.rozet ?? { k: {} }), z: { n, b: bugun } } } : k,
  );
}

/**
 * Günlük görevin ödülünü toplar: +5 güneş, üçü de toplanınca +10 ek. Ödül yalnız toplam XP'ye eklenir
 * (günlük istatistiğe yazılmaz: lige ve "güneş topla" görevine yansımaz). Verilen XP'yi döndürür.
 */
export function gorevOdulu(i: number, secenek: { konusmaYok?: boolean } = {}): { xp: number; hepsi: boolean } {
  let sonuc = { xp: 0, hepsi: false };
  guncelle((k) => {
    const r = gorevOdulunuAl(k, k.rozet?.g, gunNo(new Date()), i, secenek);
    if (!r.xp || !r.kayit) return k;
    sonuc = { xp: r.xp, hepsi: r.hepsi };
    return { ...k, xp: xpUygula(k.xp, r.xp), rozet: { ...(k.rozet ?? { k: {} }), g: r.kayit } };
  });
  return sonuc;
}

/** Haftalık denetim bu hafta yapılmadıysa `true` (geçmiş lig sırası gerekir). */
export const haftalikDenetimBekliyor = () => oku().rozet?.w !== isoHafta(new Date());

/* ---- Geçen haftanın ilk 3'üne kişisel tebrik kartı: bu cihazda hafta başına bir kez. ---- */
const PODYUM_ANAHTARI = "pl-podyum-goruldu";
export function podyumGorulduMu(anahtar: string): boolean {
  try {
    return localStorage.getItem(PODYUM_ANAHTARI) === anahtar;
  } catch {
    return true;
  }
}
export function podyumGoruldu(anahtar: string) {
  try {
    localStorage.setItem(PODYUM_ANAHTARI, anahtar);
  } catch {
    /* gizli sekme: kart yine kapanır */
  }
}

/* ---- Özet kartı: pazartesi geçen hafta, ayın 1'inde geçen ay; bu cihazda dönem başına bir kez. ---- */
const OZET_ANAHTARI = "pl-ozet-goruldu";
export function ozetGorulduMu(anahtar: string): boolean {
  try {
    return localStorage.getItem(OZET_ANAHTARI) === anahtar;
  } catch {
    return true;
  }
}
/** Kaydın güncel hâliyle dönem özeti (bkz. lib/rozet/ozet.ts). */
export const donemOzetiHazirla = (
  paket: PaketIskeleti,
  simdi: Date,
  donem: Donem,
  lig?: HaftaSirasi[],
  secenek?: PuanSecenegi,
) => donemOzeti(oku(), paket, simdi, donem, lig, secenek);
export function ozetGoruldu(anahtar: string) {
  try {
    localStorage.setItem(OZET_ANAHTARI, anahtar);
  } catch {
    /* gizli sekme: kart yine kapanır */
  }
}
