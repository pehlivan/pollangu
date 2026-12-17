import type { KalipIskeleti as Kalip, PaketIskeleti as DersPaketi } from "@/lib/icerik/sema";
import { ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import { CICEK_YAPRAK, sulamaGunu } from "./gunluk";
import type { Ilerleme } from "./ilerleme";

/**
 * Solan çiçekler (aralıklı tekrar). Yalnız 8 yaprağı da tamamlanmış çiçekler solabilir.
 *
 * Çiçeğin sulama günü: yapraklarının en az yarısının sulandığı en yakın gün (her yaprağın `done` değeri
 * son doğru cevabın günüdür). Bu günden `SUSAMA_GUN` geçince çiçek susar, `SOLMA_GUN` geçince solar.
 * Yapraklarının yarısını yeniden doğru cevaplamak çiçeği canlandırır. Tarihi bilinmeyen eski kayıtlar
 * (`1`/`true`) solmaz: ne zaman sulandığını bilmeden öğrenciyi uyarmayız.
 *
 * Kayıt biçimi değişmez; her şey `done` tarihlerinden hesaplanır (uygulama ve bildirim sunucusu aynı kuralla).
 */

export const SUSAMA_GUN = 7;
export const SOLMA_GUN = 21;

export type Tazelik = "taze" | "susadi" | "soldu";

/**
 * Yaprak günlerinden çiçeğin tazeliği. `gunler`: her yaprağın sulama günü (bilinmiyorsa `null`).
 * Yarısından azının tarihi biliniyorsa `null` (değerlendirilmez).
 */
export function tazelik(gunler: (number | null)[], bugun: number): { durum: Tazelik; gecen: number } | null {
  const yari = Math.ceil(gunler.length / 2);
  const bilinen = gunler.filter((g): g is number => g !== null).sort((a, b) => b - a);
  if (!gunler.length || bilinen.length < yari) return null;
  const gecen = Math.max(0, bugun - bilinen[yari - 1]!);
  return { durum: gecen >= SOLMA_GUN ? "soldu" : gecen >= SUSAMA_GUN ? "susadi" : "taze", gecen };
}

/** Çiçeğin tazeliği; çiçek tamamlanmadıysa (ya da tarihleri bilinmiyorsa) `null`. */
export function cicekTazeligi(ilerleme: Ilerleme, seviye: number, kalip: Kalip, bugun: number) {
  const gunler: (number | null)[] = [];
  for (const o of kalip.ogeler) {
    const d =
      ilerleme.done[ilerlemeAnahtari(seviye, kalip, o)] ??
      (seviye === 0 ? ilerleme.done[tamCumle(kalip, o)] : undefined);
    if (d === undefined) return null;
    gunler.push(sulamaGunu(d));
  }
  return tazelik(gunler, bugun);
}

export type SusayanCicek = { lv: number; k: number; durum: Exclude<Tazelik, "taze">; gecen: number };

/** Susayan ve solan çiçekler, en uzun süredir sulanmayan başta. */
export function susayanCicekler(paket: DersPaketi, ilerleme: Ilerleme, bugun: number): SusayanCicek[] {
  const o: SusayanCicek[] = [];
  paket.seviyeler.forEach((s, lv) =>
    s.kaliplar.forEach((kalip, k) => {
      const t = cicekTazeligi(ilerleme, lv, kalip, bugun);
      if (t && t.durum !== "taze") o.push({ lv, k, durum: t.durum, gecen: t.gecen });
    }),
  );
  return o.sort((a, b) => b.gecen - a.gecen || a.lv - b.lv || a.k - b.k);
}

/**
 * Paket olmadan (bildirim sunucusu) susayan çiçek sayısı: anahtarlar `seviye|Grup|tam cümle` biçimindedir;
 * son "|" öncesi çiçeği belirtir (grup başlığında da "|" olabilir, cümlede olmaz). En az 8 yaprağı
 * tamamlanmış gruplar değerlendirilir. Tarihi bilinmeyen eski anahtarlar (yalnız cümle) sayılmaz.
 */
export function susayanSayisi(done: Record<string, unknown> | undefined, bugun: number): number {
  const gruplar = new Map<string, (number | null)[]>();
  for (const [a, v] of Object.entries(done ?? {})) {
    const i = a.lastIndexOf("|");
    if (i <= 0) continue;
    const g = a.slice(0, i);
    const liste = gruplar.get(g) ?? [];
    liste.push(sulamaGunu(typeof v === "number" ? v : undefined));
    gruplar.set(g, liste);
  }
  let n = 0;
  for (const gunler of gruplar.values()) {
    if (gunler.length < CICEK_YAPRAK) continue;
    const t = tazelik(gunler, bugun);
    if (t && t.durum !== "taze") n++;
  }
  return n;
}
