/**
 * Ders (çiçek) kartı simgesi: bitki seviyeye göre (Tohum → Orman), aşama açılan yaprak sayısına göre.
 * 0 yaprak → 1. aşama, 1-3 → 2, 4-7 → 3, 8 → 4. Simgeler `public/img/ders/<bitki>-<aşama>.svg`.
 */
export const DERS_BITKILERI = ["tohum", "filiz", "cicek", "agac", "orman"] as const;

export function dersAsamasi(yaprak: number): 1 | 2 | 3 | 4 {
  return yaprak <= 0 ? 1 : yaprak <= 3 ? 2 : yaprak <= 7 ? 3 : 4;
}

/** `seviye`: 0 Tohum … 4 Orman. */
export function dersSimgesi(seviye: number, yaprak: number): string {
  const bitki = DERS_BITKILERI[Math.min(Math.max(seviye, 0), DERS_BITKILERI.length - 1)];
  return `/img/ders/${bitki}-${dersAsamasi(yaprak)}.svg`;
}
