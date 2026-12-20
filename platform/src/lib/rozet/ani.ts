/*
 * Anı mührü: bir rozet kazanıldığında ya da bir çiçek tam açtığında o günün tarihi ve o an çalışılan
 * son cümle tek satırlık not olarak saklanır. Rozet kaydının `a` alanında durur (girişliyse
 * `users/{uid}/rozet/kayit`, misafirde localStorage); en fazla ANI_AZAMI anı, en yeniler kalır.
 *
 * Anahtar: rozet için `r:<rozet kimliği>` (kademede `id@n`), çiçek için `c:<dil>:<çiçek anahtarı>`.
 * Değer: `YYYY-AA-GG|<dil>|<cümle>` (cümle en fazla CUMLE_SINIRI harf).
 */

export type Anilar = Record<string, string>;
export type Ani = { tarih: string; dil: string; cumle: string };

export const ANI_AZAMI = 100;
export const CUMLE_SINIRI = 140;
const ANAHTAR_SINIRI = 300;
const DEGER = /^(\d{4}-\d{2}-\d{2})\|([a-z]{2,3})\|([^\n]+)$/;

export const rozetAniAnahtari = (id: string) => `r:${id}`;
export const cicekAniAnahtari = (dil: string, cicek: string) => `c:${dil}:${cicek}`;

/** Saklanan değeri çözer; bozuksa null. */
export function aniOku(anilar: Anilar | undefined, anahtar: string): Ani | null {
  const m = anilar?.[anahtar]?.match(DEGER);
  return m ? { tarih: m[1]!, dil: m[2]!, cumle: m[3]! } : null;
}

/** En fazla ANI_AZAMI anı: en yeni tarihliler kalır (aynı günde anahtar sırası). */
function kirp(a: Anilar): Anilar {
  const e = Object.entries(a);
  if (e.length <= ANI_AZAMI) return a;
  e.sort(([x, t], [y, u]) => u.slice(0, 10).localeCompare(t.slice(0, 10)) || x.localeCompare(y));
  return Object.fromEntries(e.slice(0, ANI_AZAMI));
}

/** Anı ekler (aynı anahtarda yenisi geçer: tekrar kazanılan rozetin son anısı). Cümle tek satıra iner. */
export function aniEkle(
  anilar: Anilar | undefined,
  anahtar: string,
  tarih: string,
  dil: string,
  cumle: string,
): Anilar {
  const c = cumle.replace(/\s+/g, " ").trim();
  if (!c || anahtar.length > ANAHTAR_SINIRI || !/^[a-z]{2,3}$/.test(dil) || !/^\d{4}-\d{2}-\d{2}$/.test(tarih))
    return anilar ?? {};
  const kisa = c.length > CUMLE_SINIRI ? `${c.slice(0, CUMLE_SINIRI - 1).trimEnd()}…` : c;
  return kirp({ ...anilar, [anahtar]: `${tarih}|${dil}|${kisa}` });
}

/** Ham veriyi süzer: geçersiz değer ve uzun anahtar düşer. */
export function anilarCoz(ham: unknown): Anilar | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Anilar = {};
  for (const [k, v] of Object.entries(ham as Record<string, unknown>))
    if (k.length <= ANAHTAR_SINIRI && typeof v === "string" && v.length <= CUMLE_SINIRI + 20 && DEGER.test(v)) o[k] = v;
  return Object.keys(o).length ? kirp(o) : undefined;
}

/** İki cihazın anıları: birleşir, aynı anahtarda yeni tarihli kalır. */
export function anilarBirlestir(a: Anilar | undefined, b: Anilar | undefined): Anilar | undefined {
  if (!a) return b;
  if (!b) return a;
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) if (!o[k] || v.slice(0, 10) > o[k]!.slice(0, 10)) o[k] = v;
  return kirp(o);
}
