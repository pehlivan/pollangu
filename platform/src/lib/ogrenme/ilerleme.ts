import type { KalipIskeleti as Kalip, PaketIskeleti as DersPaketi } from "@/lib/icerik/sema";
import { grupBasligi, ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import { cicekDurumu, puanBirlestir, type CicekPuanlari, type PuanSecenegi } from "@/lib/ogrenme/cicekPuani";

/** Kullanıcının öğrenme durumu. Firestore'daki `users/{uid}` belgesiyle uyumludur. */
export type Ilerleme = {
  xp: number;
  /** Tamamlanan cümleler: ilerleme anahtarı → 1 */
  done: Record<string, 1 | true | number>;
  /** Günlük seri. `d`: seri dondurmanın son kapattığı gün (bkz. `seriGuncelle`). */
  streak?: { n: number; last: string; d?: string };
  /** Seviye belirleme testinin açtığı en yüksek seviye. */
  placementLevel?: number;
  /** Çiçek başına dört becerinin puanı ("4 yaprak" kuralı, bkz. `cicekPuani.ts`). */
  puan?: CicekPuanlari;
};

export const bosIlerleme = (): Ilerleme => ({ xp: 0, done: {} });

/** Bitirilen seviyenin bu oranı tamamlanınca sonraki seviye açılır. */
export const SEVIYE_ACMA_ORANI = 0.7;

export const ASAMALAR = [
  { ad: "Tohum", simge: "🌱", xp: 0 },
  { ad: "Filiz", simge: "🌿", xp: 100 },
  { ad: "Çiçek", simge: "🌸", xp: 300 },
  { ad: "Ağaç", simge: "🌳", xp: 600 },
  { ad: "Orman", simge: "🌲", xp: 1000 },
] as const;

export const asama = (xp: number) => [...ASAMALAR].reverse().find((a) => xp >= a.xp) ?? ASAMALAR[0];

/** Cümle bitti mi? İlk seviyede eski sürümün anahtarı (yalnızca tam cümle) da sayılır. */
export function ogeBittiMi(ilerleme: Ilerleme, seviye: number, kalip: Kalip, ogeIndeksi: number): boolean {
  const oge = kalip.ogeler[ogeIndeksi]!;
  return Boolean(
    ilerleme.done[ilerlemeAnahtari(seviye, kalip, oge)] || (seviye === 0 && ilerleme.done[tamCumle(kalip, oge)]),
  );
}

export const kalipBitenSayisi = (ilerleme: Ilerleme, seviye: number, kalip: Kalip): number =>
  kalip.ogeler.filter((_, i) => ogeBittiMi(ilerleme, seviye, kalip, i)).length;

export function seviyeBitenSayisi(paket: DersPaketi, ilerleme: Ilerleme, seviye: number): number {
  return paket.seviyeler[seviye]!.kaliplar.reduce((t, k) => t + kalipBitenSayisi(ilerleme, seviye, k), 0);
}

export const seviyeToplami = (paket: DersPaketi, seviye: number): number =>
  paket.seviyeler[seviye]!.kaliplar.reduce((t, k) => t + k.ogeler.length, 0);

/** Seviye açık mı: ilk seviye, seviye testiyle açılmış ya da önceki seviyenin %70'i bitmiş. */
export function seviyeAcikMi(paket: DersPaketi, ilerleme: Ilerleme, seviye: number): boolean {
  if (seviye === 0) return true;
  if (Number.isInteger(ilerleme.placementLevel) && seviye <= ilerleme.placementLevel!) return true;
  return (
    seviyeBitenSayisi(paket, ilerleme, seviye - 1) >= Math.ceil(seviyeToplami(paket, seviye - 1) * SEVIYE_ACMA_ORANI)
  );
}

/** Kalıp, bölümünün (grubunun) ilk çiçeği mi? */
/** Bölüm, grubun görünen başlığıdır ("Flower 03 | Was / were" → "Was / were"); her çiçeğin grubu ayrı numaralıdır. */
export function bolumBasiMi(paket: DersPaketi, seviye: number, kalipIndeksi: number): boolean {
  const k = paket.seviyeler[seviye]!.kaliplar;
  return kalipIndeksi === 0 || grupBasligi(k[kalipIndeksi - 1]!.grup) !== grupBasligi(k[kalipIndeksi]!.grup);
}

/** Çiçek açtı mı (her beceride 8 cümlede 4 doğru ya da toplam en az %70; `cicekPuani.ts`). */
export const cicekActiMi = (ilerleme: Ilerleme, seviye: number, kalip: Kalip, secenek?: PuanSecenegi): boolean =>
  cicekDurumu(ilerleme.puan, seviye, kalip, secenek).acti;

/**
 * Kalıp (çiçek) açık mı:
 * - seviyenin ilk çiçeği,
 * - seviye testinin ulaştığı seviyeye kadar (o seviye dahil) her bölümün ilk çiçeği,
 * - önceki çiçek açtıysa ("4 yaprak" kuralı),
 * - ya da bu çiçekte zaten çalışılmışsa (eski kuralla kazanılmış ilerleme geri alınmaz).
 */
export function kalipAcikMi(
  paket: DersPaketi,
  ilerleme: Ilerleme,
  seviye: number,
  kalipIndeksi: number,
  secenek?: PuanSecenegi,
): boolean {
  if (kalipIndeksi === 0) return true;
  const kaliplar = paket.seviyeler[seviye]!.kaliplar;
  if (
    Number.isInteger(ilerleme.placementLevel) &&
    seviye <= ilerleme.placementLevel! &&
    bolumBasiMi(paket, seviye, kalipIndeksi)
  )
    return true;
  if (cicekActiMi(ilerleme, seviye, kaliplar[kalipIndeksi - 1]!, secenek)) return true;
  return kalipBitenSayisi(ilerleme, seviye, kaliplar[kalipIndeksi]!) > 0;
}

/** Yerel tarih (YYYY-AA-GG). */
export const gunDizesi = (d: Date): string => d.toLocaleDateString("sv-SE");

/**
 * Seri dondurma: serinin arasında tek bir kaçırılan gün, `DONDURMA_ARALIGI` günde bir kez kendiliğinden
 * kapatılır. Dondurulan gün seriye eklenmez ama seri kopmaz; kapatılan gün `streak.d`'de saklanır.
 */
export const DONDURMA_ARALIGI = 7;

/** "YYYY-AA-GG" tarihini `n` gün kaydırır. */
export const tarihKaydir = (t: string, n: number): string =>
  new Date(Date.parse(`${t}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

/** Dondurma `gun`'ü kapatabilir mi (son dondurmanın üzerinden en az `DONDURMA_ARALIGI` gün geçti mi)? */
export const dondurmaHazirMi = (seri: Ilerleme["streak"], gun: string): boolean =>
  !seri?.d || seri.d <= tarihKaydir(gun, -DONDURMA_ARALIGI);

/** Dondurma bir sonraki ne zaman hazır olur (`bugun`'den kaç gün sonra; hazırsa 0). */
export function dondurmayaKalan(seri: Ilerleme["streak"], bugun: string): number {
  if (dondurmaHazirMi(seri, bugun)) return 0;
  return Math.round((Date.parse(tarihKaydir(seri!.d!, DONDURMA_ARALIGI)) - Date.parse(bugun)) / 864e5);
}

/**
 * Şu an süren seri: bugün ya da dün çalışıldıysa `n`; yalnız dün kaçırıldıysa ve dondurma dünü
 * kapatabiliyorsa yine `n` (bugün çalışınca dondurma kullanılır); aksi halde 0.
 */
export function suregelenSeri(seri: Ilerleme["streak"], bugun: string): number {
  if (!seri?.last || !seri.n) return 0;
  const dun = tarihKaydir(bugun, -1);
  if (seri.last === bugun || seri.last === dun) return seri.n;
  return seri.last === tarihKaydir(bugun, -2) && dondurmaHazirMi(seri, dun) ? seri.n : 0;
}

/** Günlük seriyi günceller: dün çalıştıysa +1 (dün dondurmayla kapanabiliyorsa da), bugün sayıldıysa aynı, aksi halde 1. */
export function seriGuncelle(seri: Ilerleme["streak"], simdi: Date): NonNullable<Ilerleme["streak"]> {
  const bugun = gunDizesi(simdi);
  const dun = tarihKaydir(bugun, -1);
  const s = seri ?? { n: 0, last: "" };
  if (s.last === bugun) return s;
  const onceki = s.d ? { d: s.d } : {};
  if (s.last === dun) return { n: s.n + 1, last: bugun, ...onceki };
  if (s.n > 0 && s.last === tarihKaydir(bugun, -2) && dondurmaHazirMi(s, dun))
    return { n: s.n + 1, last: bugun, d: dun };
  return { n: 1, last: bugun, ...onceki };
}

/**
 * Tamamlanan cümleleri birleştirir. Değer sulama günü (sayı) ise daha yeni olan kalır;
 * böylece tarihsiz eski değer (1/true) yeni tarihin üstüne yazılmaz.
 */
export function doneBirlestir(a: Ilerleme["done"], b: Ilerleme["done"]): Ilerleme["done"] {
  const o: Ilerleme["done"] = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const eski = o[k];
    o[k] =
      typeof eski === "number" && typeof v === "number"
        ? Math.max(eski, v)
        : typeof eski === "number" && eski > 1
          ? eski
          : v;
  }
  return o;
}

/** Bulut ve yerel ilerlemeyi birleştirir: tamamlananlar birleşir, XP en yükseği alınır. */
export function ilerlemeBirlestir(bulut: Ilerleme, yerel: Ilerleme): Ilerleme {
  const puan = puanBirlestir(bulut.puan, yerel.puan);
  return {
    ...bulut,
    ...yerel,
    done: doneBirlestir(bulut.done, yerel.done),
    xp: Math.max(bulut.xp || 0, yerel.xp || 0),
    ...(puan ? { puan } : {}),
  };
}

/**
 * 2026-12 içerik yenilemesinden önceki seviye büyüklükleri (Tohum 90, diğerleri 720 cümle).
 * Eski ilerlemeden hangi seviyelerin açık olduğunu hesaplamak için kullanılır.
 */
const ESKI_SEVIYE_TOPLAMLARI = [90, 720, 720, 720, 720];

/**
 * İçerik değişince eski cümlelerin anahtarları artık hiçbir yaprağa denk gelmez. Bu işlev:
 * - eski ilerlemenin açtığı seviyeleri `placementLevel` ile açık tutar (kullanıcı geri kilitlenmez),
 * - artık var olmayan cümlelerin anahtarlarını siler (Firestore'daki 5000 kayıt sınırını korur).
 * XP ve seri aynen kalır. Silinecek anahtar yoksa aynı nesneyi döndürür.
 */
export function eskiIlerlemeyiTemizle<T extends Ilerleme>(ilerleme: T, paket: DersPaketi): T {
  const gecerli = new Set<string>();
  paket.seviyeler.forEach((sv, si) =>
    sv.kaliplar.forEach((k) =>
      k.ogeler.forEach((o) => {
        gecerli.add(ilerlemeAnahtari(si, k, o));
        if (si === 0) gecerli.add(tamCumle(k, o));
      }),
    ),
  );
  const eskiler = Object.keys(ilerleme.done).filter((a) => !gecerli.has(a));
  if (!eskiler.length) return ilerleme;

  const sayac = ESKI_SEVIYE_TOPLAMLARI.map(() => 0);
  for (const a of eskiler) {
    const m = /^(\d+)\|/.exec(a);
    const si = m ? Number(m[1]) : 0;
    if (si < sayac.length) sayac[si]!++;
  }
  let acik = Number.isInteger(ilerleme.placementLevel) ? ilerleme.placementLevel! : 0;
  sayac.forEach((n, si) => {
    const sonraki = si + 1;
    if (sonraki < paket.seviyeler.length && n >= Math.ceil(ESKI_SEVIYE_TOPLAMLARI[si]! * SEVIYE_ACMA_ORANI))
      acik = Math.max(acik, sonraki);
  });

  const done = { ...ilerleme.done };
  for (const a of eskiler) delete done[a];
  return { ...ilerleme, done, ...(acik > 0 ? { placementLevel: acik } : {}) };
}
