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
