import type { PaketIskeleti as DersPaketi } from "@/lib/icerik/sema";
import type { PuanSecenegi } from "@/lib/ogrenme/cicekPuani";
import { cicekActiMi, gunDizesi, kalipAcikMi, seviyeAcikMi, type Ilerleme } from "@/lib/ogrenme/ilerleme";

/**
 * Günlük hedef ve "Bugün" ekranının saf kuralları.
 *
 * Her tamamlanan cümlenin `done` değeri, son sulandığı günün numarasıdır (yerel tarih, 1970'ten
 * beri gün). Eski kayıtlardaki `1`/`true` "tarihi bilinmiyor" demektir. Böylece bugün açılan
 * yapraklar sayılabilir; ileride "solan çiçekler" (birkaç gün sulanmayan çiçeklerin tekrarı)
 * de aynı tarihlerden hesaplanacak, kayıt biçimi değişmeyecek.
 */

/** Bir çiçekte 8 yaprak var; günlük hedef 3 çiçek. */
export const GUNLUK_HEDEF_CICEK = 3;
export const CICEK_YAPRAK = 8;
export const GUNLUK_HEDEF_YAPRAK = GUNLUK_HEDEF_CICEK * CICEK_YAPRAK;

/** Eski kayıtlarda tarih yerine duran değerler; bunlardan büyük sayılar gün numarasıdır. */
const ILK_GUN = 10_000; // 1997: bundan küçük sayılar gün numarası değildir.

/** Yerel takvim gününün numarası (saat dilimine göre gece yarısında değişir). */
export function gunNo(d: Date): number {
  const [y, a, g] = gunDizesi(d).split("-").map(Number);
  return Math.round(Date.UTC(y!, a! - 1, g!) / 864e5);
}

/** `done` değerinden son sulama günü; bilinmiyorsa `null`. */
export const sulamaGunu = (deger: Ilerleme["done"][string] | undefined): number | null =>
  typeof deger === "number" && deger >= ILK_GUN ? deger : null;

/** Verilen gün açılan (ya da tekrar sulanan) yaprak sayısı. */
export const gununYapraklari = (ilerleme: Ilerleme, gun: number): number =>
  Object.values(ilerleme.done).filter((v) => sulamaGunu(v) === gun).length;

/** Bugünkü XP sayacına ekler; gün değiştiyse sıfırdan başlar. */
export const bugunkuXpEkle = (
  sayac: { d: string; xp: number } | undefined,
  xp: number,
  bugun: string,
): { d: string; xp: number } => ({ d: bugun, xp: Math.max(0, (sayac?.d === bugun ? sayac.xp : 0) + xp) });

/** Sayacın bugünkü değeri (başka güne aitse 0). */
export const bugunkuXp = (sayac: { d: string; xp: number } | undefined, bugun: string) =>
  sayac?.d === bugun ? sayac.xp : 0;

export type GunlukOzet = {
  yaprak: number;
  hedef: number;
  /** 0–1 arası, hedefe göre doluluk. */
  oran: number;
  /** Bugün tamamlanan tam çiçek eşdeğeri (8 yaprak = 1 çiçek). */
  cicek: number;
  tamam: boolean;
};

export function gunlukOzet(ilerleme: Ilerleme, gun: number, hedef = GUNLUK_HEDEF_YAPRAK): GunlukOzet {
  const yaprak = gununYapraklari(ilerleme, gun);
  return {
    yaprak,
    hedef,
    oran: Math.min(1, yaprak / hedef),
    cicek: Math.floor(yaprak / CICEK_YAPRAK),
    tamam: yaprak >= hedef,
  };
}

/**
 * "Kaldığın yerden devam et": son çiçek açmadıysa ("4 yaprak" kuralı) o; açtıysa aynı seviyede sıradaki
 * açık ve açmamış çiçek; seviye bittiyse sonraki açık seviyelerde ilk bitmemiş çiçek.
 */
export function devamHedefi(
  paket: DersPaketi,
  ilerleme: Ilerleme,
  son?: { lv: number; k: number },
  secenek?: PuanSecenegi,
): { lv: number; k: number } {
  const bitmedi = (lv: number, k: number) => {
    const p = paket.seviyeler[lv]?.kaliplar[k];
    return !!p && kalipAcikMi(paket, ilerleme, lv, k, secenek) && !cicekActiMi(ilerleme, lv, p, secenek);
  };
  const baslangic = son && paket.seviyeler[son.lv] && seviyeAcikMi(paket, ilerleme, son.lv) ? son : { lv: 0, k: 0 };
  for (let lv = baslangic.lv; lv < paket.seviyeler.length; lv++) {
    if (!seviyeAcikMi(paket, ilerleme, lv)) break;
    const n = paket.seviyeler[lv]!.kaliplar.length;
    for (let k = lv === baslangic.lv ? baslangic.k : 0; k < n; k++) if (bitmedi(lv, k)) return { lv, k };
  }
  // Açık her şey bittiyse son yerde kal (tekrar için).
  return baslangic;
}
