import { levenshtein, normalize } from "./cevap";

/**
 * Konuşma geri bildirimi: beklenen cümlenin her kelimesi, tanımanın duyduğu metinle hizalanır
 * (en uzun ortak alt dizi). Hizada karşılığı olmayan kelimeler "tutmadı" sayılır ve ekranda işaretlenir.
 * Kelimeler ekrandaki biçimiyle (harekeli, vurgulu, noktalamalı) döner; karşılaştırma `normalize` iledir.
 */

export type KelimeDurumu = { kelime: string; tuttu: boolean };

/** Küçük tanıma hataları ("color"/"colour", "it's"/"its") kelimeyi tutmamış saymaz. */
function benzer(a: string, b: string): boolean {
  if (a === b || a.replace(/'/g, "") === b.replace(/'/g, "")) return true;
  const n = Math.max(a.length, b.length);
  return n >= 4 && levenshtein(a, b) <= (n >= 8 ? 2 : 1);
}

export function kelimeFarki(beklenen: string, duyulan: string): KelimeDurumu[] {
  const gorunen = beklenen.split(/\s+/).filter(Boolean);
  // Ekrandaki bir kelime sadeleşince birkaç parçaya bölünebilir ("c'est-à-dire" → "c'est a dire");
  // parçalar ayrı ayrı hizalanır, kelime ancak bütün parçaları duyulduysa tutmuş sayılır.
  // Yalnız noktalamadan oluşan parça ("—", "?") hiç karşılaştırılmaz, tutmuş sayılır.
  const b: string[] = [];
  const sahip: number[] = [];
  gorunen.forEach((k, i) => {
    for (const p of normalize(k).split(" ").filter(Boolean)) {
      b.push(p);
      sahip.push(i);
    }
  });
  const d = normalize(duyulan).split(" ").filter(Boolean);
  // LCS tablosu (cümleler kısa: 3–15 kelime).
  const m = b.length;
  const n = d.length;
  const t = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      t[i]![j] = benzer(b[i]!, d[j]!) ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const eksik = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < m) {
    if (j < n && benzer(b[i]!, d[j]!)) {
      i++;
      j++;
    } else if (j >= n || t[i + 1]![j]! >= t[i]![j + 1]!) {
      eksik.add(sahip[i]!);
      i++;
    } else j++;
  }
  return gorunen.map((kelime, k) => ({ kelime, tuttu: !eksik.has(k) }));
}

/** Tutmayan kelime sayısı. */
export const tutmayanSayisi = (fark: KelimeDurumu[]) => fark.filter((f) => !f.tuttu).length;
