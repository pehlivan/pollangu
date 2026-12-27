/**
 * Lider tablosu (Lig) kuralları. Saf ve testlidir; sunucu (`sunucu.ts`) ve uygulama aynı kuralı kullanır.
 *
 * Üç sıralama:
 * - `hafta`: bu haftanın XP'si. Hafta pazartesi başlar (Türkiye saati), her pazartesi sıfırlanır.
 *   Kaynak: `users/{uid}/istat/gunluk` günlük XP sayacı (`x`).
 * - `seri`: güncel sulama serisi (son çalışma bugün ya da dünse; yoksa 0).
 * - `cicek`: tüm zamanlarda 8 yaprağı da açılmış çiçek sayısı.
 *
 * Gizlilik: listede yalnız kullanıcı adı (ilk ad + soyadın baş harfi) ve avatar görünür; e-posta asla.
 * Profilde "Sıralamada görünme" seçilirse kullanıcı hiçbir listede yer almaz.
 */
import type { Istat } from "@/lib/uygulama/istat";
import { suregelenSeri } from "@/lib/ogrenme/ilerleme";
import { avatarGecerliMi, VARSAYILAN_AVATAR } from "./avatarlar";

export const LIG_TURLERI = ["hafta", "seri", "cicek"] as const;
export type LigTuru = (typeof LIG_TURLERI)[number];

/** Dağda gösterilen kişi sayısı. */
export const ZIRVE_SAYISI = 10;

export type LigSatiri = { uid: string; ad: string; avatar: string; deger: number };
/** `ilk`: ilk 10; `degerler`: listede olan herkesin değeri, büyükten küçüğe (kimlik yok, yalnız sıra hesabı için). */
export type LigTablosu = { ilk: LigSatiri[]; degerler: number[] };
export type LigVerisi = Record<LigTuru, LigTablosu> & { haftaBasi: number; zaman: number };

/** Kullanıcının lig ayarı (`users/{uid}/lig/ayar` belgesi ve yerel kayıttaki `lig` alanı). */
export type LigAyari = { a?: string; g?: boolean };

export function ligAyarCoz(ham: unknown): LigAyari {
  if (!ham || typeof ham !== "object") return {};
  const h = ham as Record<string, unknown>;
  const o: LigAyari = {};
  if (avatarGecerliMi(h.a)) o.a = h.a;
  if (typeof h.g === "boolean") o.g = h.g;
  return o;
}

const GUN_MS = 864e5;
/** Gün numarasının haftanın günü (0 = Pazartesi … 6 = Pazar). */
const haftaGunu = (gun: number) => (new Date(gun * GUN_MS).getUTCDay() + 6) % 7;
/** Bu haftanın pazartesisinin gün numarası. */
export const haftaBasi = (gun: number) => gun - haftaGunu(gun);
/** Ligin yenilenmesine kalan gün (pazartesi 00:00'a kadar; pazar günü 1). */
export const yenilenmeyeKalan = (gun: number) => 7 - haftaGunu(gun);

/** Bu hafta (pazartesiden bugüne) kazanılan XP. */
export function haftalikXp(istat: Istat | undefined, bugun: number): number {
  const bas = haftaBasi(bugun);
  let t = 0;
  for (const [g, v] of Object.entries(istat ?? {})) {
    const n = Number(g);
    if (n >= bas && n <= bugun) t += Math.max(0, Math.round(v?.x ?? 0));
  }
  return t;
}

/** "YYYY-AA-GG" gün dizesi. */
const tarih = (gun: number) => new Date(gun * GUN_MS).toISOString().slice(0, 10);

/**
 * Güncel seri: son sulama bugün ya da dünse (ya da yalnız dün kaçırılıp seri dondurma dünü kapatabiliyorsa)
 * kayıtlı seri, değilse kırılmıştır (0).
 */
export function guncelSeri(
  seri: { n?: unknown; last?: unknown; d?: unknown } | undefined | null,
  bugun: number,
): number {
  if (!seri || typeof seri.last !== "string" || typeof seri.n !== "number") return 0;
  if (seri.last > tarih(bugun)) return 0;
  const n = Math.max(0, Math.round(seri.n));
  return suregelenSeri({ n, last: seri.last, d: typeof seri.d === "string" ? seri.d : undefined }, tarih(bugun));
}

/**
 * Listede görünen ad: kullanıcı adı ya da hesap adı. Birden çok kelimeyse ilk ad + soyadının
 * baş harfi ("Ayşe Yılmaz" → "Ayşe Y."). Ad yoksa uid'den sabit bir takma ad.
 */
export function gorunenAd(ad: string | null | undefined, uid: string): string {
  const k = (ad ?? "").replace(/\s+/g, " ").trim();
  if (!k || k.includes("@")) return `Çiçekçi ${uid.slice(0, 4).toUpperCase()}`;
  const p = k.split(" ");
  const ilk = p[0]!.slice(0, 16);
  return p.length > 1 ? `${ilk} ${p[p.length - 1]!.charAt(0).toLocaleUpperCase("tr")}.` : ilk;
}

export type LigGirdisi = {
  uid: string;
  ad: string | null;
  ayar: LigAyari;
  deger: Record<LigTuru, number>;
};

/** Girdilerden üç tabloyu kurar. Gizli olanlar ve değeri 0 olanlar listeye girmez. */
export function siralamaKur(girdiler: LigGirdisi[], haftaBasiGun: number, zaman: number): LigVerisi {
  const kur = (tur: LigTuru): LigTablosu => {
    const satirlar = girdiler
      .filter((g) => !g.ayar.g && g.deger[tur] > 0)
      .map((g) => ({
        uid: g.uid,
        ad: gorunenAd(g.ad, g.uid),
        avatar: g.ayar.a ?? VARSAYILAN_AVATAR,
        deger: g.deger[tur],
      }))
      .sort((a, b) => b.deger - a.deger || a.ad.localeCompare(b.ad, "tr") || a.uid.localeCompare(b.uid));
    return { ilk: satirlar.slice(0, ZIRVE_SAYISI), degerler: satirlar.map((s) => s.deger) };
  };
  return { hafta: kur("hafta"), seri: kur("seri"), cicek: kur("cicek"), haftaBasi: haftaBasiGun, zaman };
}

export type Yerlesim = {
  /**
   * Kullanıcı eklenmiş ilk 10 (kullanıcı ilk 10'daysa içinde `ben: true` ile). `no`: listede gösterilen
   * sıra; kartla aynı kural (eşit değerdekiler aynı sırayı paylaşır: 1, 2, 2, 2, 5).
   */
  ilk: (LigSatiri & { ben?: boolean; no: number })[];
  /** Kullanıcının sırası; değeri 0 ise (henüz listede değil) `null`. */
  sira: number | null;
  toplam: number;
  /** Bir üst sıraya çıkmak için gereken fark (birinciyse ya da listede değilse `null`). */
  ustSirayaFark: number | null;
  /** İlk 10'a girmek için gereken fark (zaten içindeyse ya da kademe grubundaysa `null`). */
  zirveyeFark: number | null;
};

/**
 * Kullanıcıyı (yerel, en güncel değeriyle) tabloya yerleştirir. Sunucudaki değeri birkaç dakika
 * eski olabilir; `sunucudakiDeger` verilirse o eski değer çıkarılıp yenisi konur. Misafir için de
 * çalışır: "giriş yapsan burada olurdun" gösterilir.
 */
export function kendiniYerlestir(
  tablo: LigTablosu,
  ben: LigSatiri,
  sunucudakiDeger?: number | null,
  /** Listede gösterilecek kişi sayısı (genel ligde ilk 10; kademe grubunda grubun hepsi). */
  sinir: number = ZIRVE_SAYISI,
): Yerlesim {
  const degerler = [...tablo.degerler];
  if (sunucudakiDeger) {
    const i = degerler.indexOf(sunucudakiDeger);
    if (i >= 0) degerler.splice(i, 1);
  }
  const digerleri = tablo.ilk.filter((s) => s.uid !== ben.uid);
  /** Sıra = kendinden büyük değer sayısı + 1 (kart ve liste aynı kuralı kullanır). */
  const numarala = (satirlar: (LigSatiri & { ben?: boolean })[], tum: number[]) =>
    satirlar.map((s) => ({ ...s, no: tum.filter((v) => v > s.deger).length + 1 }));
  if (ben.deger <= 0) {
    return {
      ilk: numarala(digerleri.slice(0, sinir), degerler),
      sira: null,
      toplam: degerler.length,
      ustSirayaFark: null,
      zirveyeFark:
        sinir === ZIRVE_SAYISI ? (degerler.length >= ZIRVE_SAYISI ? degerler[ZIRVE_SAYISI - 1]! + 1 : 1) : null,
    };
  }
  const ustte = degerler.filter((v) => v > ben.deger);
  const sira = ustte.length + 1;
  // Eşit değerdekilerin önüne konur: aynı sırayı paylaşırlar, kullanıcı da kendini listede görür.
  const ilk: (LigSatiri & { ben?: boolean })[] = [...digerleri];
  const yer = ilk.findIndex((s) => s.deger <= ben.deger);
  ilk.splice(yer < 0 ? ilk.length : yer, 0, { ...ben, ben: true });
  const ustDeger = ustte.length ? Math.min(...ustte) : null;
  const onuncu = degerler.length >= ZIRVE_SAYISI ? degerler[ZIRVE_SAYISI - 1]! : null;
  return {
    ilk: numarala(ilk.slice(0, sinir), [...degerler, ben.deger]),
    sira,
    toplam: degerler.length + 1,
    ustSirayaFark: ustDeger === null ? null : ustDeger - ben.deger + 1,
    zirveyeFark: sinir !== ZIRVE_SAYISI || sira <= ZIRVE_SAYISI || onuncu === null ? null : onuncu - ben.deger + 1,
  };
}

/* ---- Geçmiş haftalar (lig rozetleri ve özet kartı) ----
 * Haftanın final sırası saklanmaz: günlük XP 120 gün tutulduğu (`istat`) için geçmiş haftaların
 * tablosu aynı veriden yeniden kurulur. Oyuncu = o hafta XP kazanmış ve sıralamada görünen kişi.
 */

/** Rozetler ve özet kartı için geriye dönük hesaplanan hafta sayısı. */
export const GECMIS_HAFTA = 6;

/** `bas` pazartesisiyle başlayan haftanın (7 gün) XP'si. */
export function haftaXp(istat: Istat | undefined, bas: number): number {
  let t = 0;
  for (const [g, v] of Object.entries(istat ?? {})) {
    const n = Number(g);
    if (n >= bas && n < bas + 7) t += Math.max(0, Math.round(v?.x ?? 0));
  }
  return t;
}

/** Bir haftanın tablosu: herkesin XP'si (sıra hesabı için) ve listede olanların değerleri. */
export type HaftaTablosu = { bas: number; xp: Map<string, number>; degerler: number[] };

/** Kullanıcının geçmiş bir haftadaki yeri. Listede değilse (gizli ya da XP'siz) `sira: null`. */
export type HaftaSirasi = { bas: number; sira: number | null; oyuncu: number; xp?: number };

/** Biten haftanın tablosunu kurar. Gizli olanlar ve o hafta XP kazanmayanlar listeye girmez. */
export function haftaTablosu(
  girdiler: { uid: string; gizli?: boolean; istat: Istat | undefined }[],
  bas: number,
): HaftaTablosu {
  const xp = new Map<string, number>();
  for (const g of girdiler) {
    if (g.gizli) continue;
    const x = haftaXp(g.istat, bas);
    if (x > 0) xp.set(g.uid, x);
  }
  return { bas, xp, degerler: [...xp.values()].sort((a, b) => b - a) };
}

/** Kullanıcının o haftaki sırası (eşit XP'de aynı sıra) ve oyuncu sayısı. */
export function haftaSirasi(t: HaftaTablosu, uid: string): HaftaSirasi {
  const ben = t.xp.get(uid);
  const sira = ben === undefined ? null : t.degerler.filter((v) => v > ben).length + 1;
  return { bas: t.bas, sira, oyuncu: t.degerler.length, xp: ben ?? 0 };
}

/** Haftanın kazananları: en çok XP toplayan `n` kişi (eşitlikte uid sırası; sıra `haftaSirasi` ile aynı). */
export function haftaKazananlari(t: HaftaTablosu, n = 3): { uid: string; xp: number; sira: number }[] {
  return [...t.xp.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n)
    .map(([uid, xp]) => ({ uid, xp, sira: t.degerler.filter((v) => v > xp).length + 1 }));
}

/** Bu haftadan önceki `GECMIS_HAFTA` haftanın pazartesileri, yeniden eskiye. */
export const gecmisHaftaBaslari = (bugun: number) =>
  Array.from({ length: GECMIS_HAFTA }, (_, i) => haftaBasi(bugun) - 7 * (i + 1));

/**
 * Gölge lig ("Geçen haftaki sen"): bu haftanın XP'si (pazartesiden bugüne) ile geçen haftanın aynı
 * gününe kadarki XP'si ve geçen haftanın tamamı. Yalnız günlük istatistikten; yeni kayıt yok.
 */
export function golgeHafta(istat: Istat | undefined, bugun: number): { bu: number; gecen: number; gecenTam: number } {
  const bas = haftaBasi(bugun);
  return {
    bu: haftalikXp(istat, bugun),
    gecen: haftalikXp(istat, bugun - 7),
    gecenTam: haftaXp(istat, bas - 7),
  };
}
