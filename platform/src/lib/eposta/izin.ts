/*
 * Yenilik ve kampanya e-postaları için açık onay (gizlilik politikası 4. ve 8. bölüm). Belge
 * `users/{uid}/izin/eposta`: `o` onay var mı, `a` son onay zamanı, `g` son geri alma zamanı (ikisi de
 * sunucu zamanı; Firestore kuralı yazılan zamanın `request.time` olduğunu denetler). Varsayılan kapalıdır:
 * belge yoksa onay yok. Hesap bildirimleri (ör. hesap silme onayı) bu onaydan etkilenmez.
 */

export const IZIN_KOLEKSIYONU = "izin";
export const EPOSTA_IZNI = "eposta";

export type EpostaIzni = { acik: boolean; onay: number | null; geriAlma: number | null };

/** Firestore Timestamp, Date ya da milisaniye → milisaniye; tanınmazsa null. */
export function zamanMs(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v instanceof Date) return v.getTime();
  if (v && typeof v === "object" && typeof (v as { toMillis?: unknown }).toMillis === "function")
    return (v as { toMillis: () => number }).toMillis();
  return null;
}

/** Ham belge → onay durumu (bozuk ya da eksikse kapalı). */
export function izinCoz(ham: unknown): EpostaIzni {
  const d = ham && typeof ham === "object" ? (ham as Record<string, unknown>) : {};
  return { acik: d.o === true, onay: zamanMs(d.a), geriAlma: zamanMs(d.g) };
}

/**
 * Yazılacak alanlar: onay verilince `a`, geri alınınca `g` şimdiki sunucu zamanı olur; öbür zaman
 * olduğu gibi kalır (merge ile yazılır). `simdi` istemcide `serverTimestamp()` değeridir.
 */
export function izinYazimi<T>(acik: boolean, simdi: T): { o: boolean; a?: T; g?: T } {
  return acik ? { o: true, a: simdi } : { o: false, g: simdi };
}

/** Duyuru e-postası alıcıları: doğrulanmış adresi olan ve onay vermiş kullanıcılar. */
export function duyuruAlicilari(
  kullanicilar: { uid: string; eposta: string | null; dogrulandi: boolean }[],
  onaylilar: ReadonlySet<string>,
): string[] {
  return kullanicilar.filter((k) => k.eposta && k.dogrulandi && onaylilar.has(k.uid)).map((k) => k.eposta!);
}
