import { ONERI_AZAMI_RED, type OneriKaydi } from "@/lib/bildirim/bildirim";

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

/**
 * "Tekrar hoş geldin" kartındaki isteğe bağlı "Hatırlatmaları aç" düğmesi: girişli, tarayıcı web push
 * destekliyor (Android uygulaması ve ana ekrana eklenmemiş iPhone hayır), bu cihazda bildirim kapalı,
 * izin reddedilmemiş ve "Akşam hatırlatayım mı?" kartına iki kez "Şimdi değil" denmemiş.
 * Düğme çıktığı gün o kart gizlenir (aynı gün iki kez sorulmasın).
 */
export function hatirlatmaDugmesiGosterilsinMi(d: {
  girisli: boolean;
  destek: "var" | "yok" | "ios-ana-ekran";
  acik: boolean;
  izin: "default" | "granted" | "denied";
  red: OneriKaydi | null;
}): boolean {
  if (!d.girisli || d.destek !== "var" || d.acik || d.izin === "denied") return false;
  return !d.red || d.red.n < ONERI_AZAMI_RED;
}
