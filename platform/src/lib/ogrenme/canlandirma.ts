/*
 * Harcanabilir güneş ve nazik canlandırma.
 *
 * Güneş (XP) hiç azalmaz: toplam `xp` aynen kalır (lig, rozet eşikleri ve aşama ona bakar). Harcanan
 * miktar ayrı bir sayaçta tutulur; harcanabilir bakiye = toplam XP − harcanan. Sayaç rozet kaydının
 * `h` alanındadır: { s: toplam harcanan, c: son canlandırmanın gün numarası }.
 *
 * Nazik canlandırma: seri yalnız dün kaçırıldığı için kırılacaksa ve otomatik seri dondurma dünü
 * kapatamıyorsa (7 günde bir hakkı kullanılmış), 50 güneşle dün kapatılır: `streak.last` dün olur,
 * seri sayısı artmaz (dondurmadaki gibi kapatılan gün seriye eklenmez) ve seri sürer. En fazla 1 gün
 * geriye, 7 günde bir kez. Otomatik dondurmaya (`streak.d`) dokunulmaz.
 */
import { dondurmaHazirMi, tarihKaydir, type Ilerleme } from "./ilerleme";

export const CANLANDIRMA_BEDELI = 50;
/** İki canlandırma arasında en az bu kadar gün (haftada bir). */
export const CANLANDIRMA_ARALIGI = 7;

export type Harcama = { s: number; c?: number };

/** Ham `h` alanını süzer. */
export function harcamaCoz(ham: unknown): Harcama | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const { s, c } = ham as Record<string, unknown>;
  if (typeof s !== "number" || !Number.isInteger(s) || s < 0 || s > 1_000_000) return undefined;
  const o: Harcama = { s };
  if (typeof c === "number" && Number.isInteger(c) && c >= 10000 && c <= 1_000_000) o.c = c;
  return o;
}

/** İki cihazın sayacı: harcanan yalnız artar (büyük olan), son canlandırma günü de büyük olan. */
export function harcamaBirlestir(a: Harcama | undefined, b: Harcama | undefined): Harcama | undefined {
  if (!a) return b;
  if (!b) return a;
  const o: Harcama = { s: Math.max(a.s, b.s) };
  const c = Math.max(a.c ?? 0, b.c ?? 0);
  if (c) o.c = c;
  return o;
}

/** Harcanabilir güneş: toplam XP − harcanan (en az 0). */
export const gunesBakiyesi = (xp: number, h: Harcama | undefined): number =>
  Math.max(0, Math.round(xp || 0) - (h?.s ?? 0));

export type CanlandirmaDurumu = {
  /** Kurtarılacak seri. */
  seri: number;
  /** Kapatılacak gün (dün, YYYY-AA-GG). */
  gun: string;
  bedel: number;
  bakiye: number;
  /** Bakiye bedele yetiyor mu. */
  yeterli: boolean;
  /** Bu hafta hakkı var mı; yoksa kaç gün sonra yeniden. */
  hakVar: boolean;
  hakaKalan: number;
};

/**
 * Bugün canlandırma kartı gerekir mi: seri > 0, son sulama önceki gün (yalnız dün kaçırıldı) ve
 * otomatik dondurma dünü kapatamıyor. Gerekmiyorsa `null`. `bugun` YYYY-AA-GG, `bugunNo` gün numarası.
 */
export function canlandirmaDurumu(
  seri: Ilerleme["streak"],
  xp: number,
  h: Harcama | undefined,
  bugun: string,
  bugunNo: number,
): CanlandirmaDurumu | null {
  if (!seri?.n || seri.last !== tarihKaydir(bugun, -2)) return null;
  const dun = tarihKaydir(bugun, -1);
  if (dondurmaHazirMi(seri, dun)) return null;
  const bakiye = gunesBakiyesi(xp, h);
  const hakaKalan = h?.c ? Math.max(0, h.c + CANLANDIRMA_ARALIGI - bugunNo) : 0;
  return {
    seri: seri.n,
    gun: dun,
    bedel: CANLANDIRMA_BEDELI,
    bakiye,
    yeterli: bakiye >= CANLANDIRMA_BEDELI,
    hakVar: hakaKalan === 0,
    hakaKalan,
  };
}

/**
 * Canlandırır: dün kapanır (`streak.last` = dün, `n` ve `d` aynı), harcanan +50, son canlandırma bugün.
 * Şartlar tutmuyorsa `null`.
 */
export function canlandir(
  seri: Ilerleme["streak"],
  xp: number,
  h: Harcama | undefined,
  bugun: string,
  bugunNo: number,
): { streak: NonNullable<Ilerleme["streak"]>; h: Harcama } | null {
  const d = canlandirmaDurumu(seri, xp, h, bugun, bugunNo);
  if (!d || !d.yeterli || !d.hakVar) return null;
  return {
    streak: { ...seri!, last: d.gun },
    h: { s: (h?.s ?? 0) + CANLANDIRMA_BEDELI, c: bugunNo },
  };
}
