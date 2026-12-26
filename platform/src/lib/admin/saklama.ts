/**
 * Saklama süreleri (gizlilik politikası 11. bölüm). Yönetim işlem kayıtları (`adminKayit`) 2 yıl tutulur;
 * daha eskileri her sabah bildirim cron'unda silinir (`eskiIslemKayitlariniSil`).
 */
export const ISLEM_KAYDI_SAKLAMA_YIL = 2;

/** Bu andan (ms) daha eski işlem kayıtları silinir: şimdiden tam 2 takvim yılı önce. */
export function islemKaydiSiniri(simdi: number): number {
  const d = new Date(simdi);
  d.setUTCFullYear(d.getUTCFullYear() - ISLEM_KAYDI_SAKLAMA_YIL);
  return d.getTime();
}

/** Profil görüntüleme kaydının dilimi: aynı yönetici + kişi için bu süre içinde tek kayıt. */
export const PROFIL_KAYIT_DILIMI_MS = 10 * 60 * 1000;

/** Profil görüntüleme kaydının sabit belge kimliği (aynı dilimde ikinci yazım reddedilir). */
export const profilKayitKimligi = (adminUid: string, uid: string, simdi: number) =>
  `pg_${adminUid}_${uid}_${Math.floor(simdi / PROFIL_KAYIT_DILIMI_MS)}`;
