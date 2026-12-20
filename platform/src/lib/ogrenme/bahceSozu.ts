import type { Istat } from "@/lib/uygulama/istat";
import { sulamaGunu } from "./gunluk";
import type { Ilerleme } from "./ilerleme";

/**
 * Bahçe sözü: öğrenci 7, 14 ya da 30 günlük söz verir. Sözün her günü, o gün en az bir yaprak
 * çalışıldıysa "tutuldu" sayılır. Kaçırılan gün sözü bozmaz, yalnız sayılmaz; süre dolunca kaç günün
 * tutulduğu gösterilir. Bütün günler tutulursa o uzunluğun rozeti kazanılır (rozet kuralı `pledgeKept`).
 *
 * Kayıt yalnız `{ n: gün sayısı, b: başlangıç günü }` (rozet kaydının `z` alanı); ilerleme zaten var olan
 * verilerden hesaplanır: rozet kaydındaki günlük yaprak sayıları (`y`), yaprakların son sulama günleri
 * (`done`) ve günlük beceri sayaçları (`istat`, Kovan/YDS hariç).
 */
export const SOZ_SURELERI = [7, 14, 30] as const;
export type SozSuresi = (typeof SOZ_SURELERI)[number];
export type BahceSozu = { n: SozSuresi; b: number };

export const sozSuresiMi = (n: unknown): n is SozSuresi => SOZ_SURELERI.includes(n as SozSuresi);

/** Ham veriden söz; bozuksa `undefined`. */
export function sozCoz(ham: unknown): BahceSozu | undefined {
  if (!ham || typeof ham !== "object") return undefined;
  const h = ham as Record<string, unknown>;
  if (!sozSuresiMi(h.n) || typeof h.b !== "number" || !Number.isInteger(h.b) || h.b < 10_000) return undefined;
  return { n: h.n, b: h.b };
}

/** Çalışma günleri hesaplanırken bakılan alanlar. */
export type CalismaVerisi = Pick<Ilerleme, "done"> & { istat?: Istat; rozet?: { y?: Record<string, number> } };

/** En az bir yaprağın çalışıldığı günler (gün numarası). */
export function calisilanGunler(g: CalismaVerisi): Set<number> {
  const gunler = new Set<number>();
  for (const [d, n] of Object.entries(g.rozet?.y ?? {})) if (n > 0) gunler.add(Number(d));
  for (const v of Object.values(g.done)) {
    const d = sulamaGunu(v);
    if (d !== null) gunler.add(d);
  }
  for (const [d, v] of Object.entries(g.istat ?? {}))
    if (Object.values(v.b ?? {}).some((s) => s[0] > 0)) gunler.add(Number(d));
  return gunler;
}

export type SozDurumu = {
  n: SozSuresi;
  /** Sözün kaçıncı günü (1…n); süre dolduysa n. */
  gun: number;
  /** Tutulan gün sayısı. */
  tutulan: number;
  /** Her gün: true tutuldu, false kaçtı, null henüz gelmedi (bugün çalışılmadıysa bugün de null). */
  gunler: (boolean | null)[];
  /** Süre doldu (son günün ertesi geldi). */
  bitti: boolean;
  /** Bütün günler tutuldu. */
  tamam: boolean;
};

export function sozDurumu(soz: BahceSozu, calisilan: Set<number>, bugun: number): SozDurumu {
  const gunler: (boolean | null)[] = [];
  for (let i = 0; i < soz.n; i++) {
    const d = soz.b + i;
    if (calisilan.has(d)) gunler.push(true);
    else gunler.push(d < bugun ? false : null);
  }
  const tutulan = gunler.filter((x) => x === true).length;
  return {
    n: soz.n,
    gun: Math.min(soz.n, Math.max(1, bugun - soz.b + 1)),
    tutulan,
    gunler,
    bitti: bugun >= soz.b + soz.n,
    tamam: tutulan >= soz.n,
  };
}

/** Rozet kuralı için: söz tam tutulduysa `{ "<n>": 1 }`. */
export function tutulanSoz(soz: BahceSozu | undefined, g: CalismaVerisi, bugun: number): Record<string, number> {
  if (!soz) return {};
  return sozDurumu(soz, calisilanGunler(g), bugun).tamam ? { [String(soz.n)]: 1 } : {};
}

/** Yeni söz bugün başlar; süren söz bitmeden yenisi verilemez. */
export function sozVerilebilir(soz: BahceSozu | undefined, bugun: number): boolean {
  return !soz || bugun >= soz.b + soz.n;
}
