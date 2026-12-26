/** Bu kadar gün ve fazlası ara verip dönene Bugün'de "Tekrar hoş geldin" kartı çıkar. */
export const GERI_DONUS_ARASI = 3;

const gun = (t: string) => Date.parse(`${t}T00:00:00Z`) / 864e5;

/**
 * Ara verip dönen öğrenci: son çalışma günü (`streak.last`, "YYYY-AA-GG") bugünden en az 3 gün
 * önceyse aradaki gün sayısı, değilse (bugün/yakında çalışmış ya da hiç çalışmamış) `null`.
 * Bildirim ya da e-postası olmayanlara da dönüşte kaldığı yeri hatırlatır (yönetim "Geri çağırma").
 */
export function geriDonusArasi(son: string | undefined, bugun: string): number | null {
  if (!son || !/^\d{4}-\d{2}-\d{2}$/.test(son)) return null;
  const n = Math.round(gun(bugun) - gun(son));
  return Number.isFinite(n) && n >= GERI_DONUS_ARASI ? n : null;
}
