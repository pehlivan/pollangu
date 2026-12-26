/**
 * Hesap silme (saf, testli). Google Play, hesap açılabilen uygulamada hem uygulamanın içinden hem
 * webden (/hesap-sil) hesabı ve verileri silme yolu ister. Silme geri alınamaz; kullanıcı onay
 * kelimesini yazmadan düğme çalışmaz.
 */

/** Kullanıcının kutuya yazması gereken kelime. */
export const SILME_ONAYI = "SİL";

/** "sil", "SİL", "Sil" ve Türkçe klavyesizlerin yazacağı "SIL" kabul edilir. */
export function silmeOnayiGecerli(metin: string | null | undefined): boolean {
  if (typeof metin !== "string") return false;
  const t = metin.trim().toLocaleUpperCase("tr");
  return t === SILME_ONAYI || t === "SIL";
}

/** Sunucuda silinen kullanıcı belgeleri: `users/{uid}` ve bütün alt koleksiyonları (özyinelemeli). */
export const SILINEN_ALT_KOLEKSIYONLAR = ["istat", "kelime", "rozet", "sinav", "lig", "bildirim", "izin"] as const;

/** Bu cihazda silinen yerel anahtarlar: ilerleme ve hesaba bağlı tercihler. */
export function silinecekYerelAnahtarlar(anahtarlar: string[]): string[] {
  return anahtarlar.filter((a) => a === "pollangu" || a.startsWith("pollangu-") || a.startsWith("pl-"));
}

export type SilmeSonucu = { tamam: true } | { tamam: false; hata: SilmeHatasi };
export type SilmeHatasi = "giris-yok" | "onay" | "sunucu-hazir-degil" | "basarisiz";

export const SILME_HATALARI: Record<SilmeHatasi | "sunucu-ulasilamadi", string> = {
  "giris-yok": "Oturumun kapanmış. Tekrar giriş yapıp yeniden dene.",
  onay: `Silmek için kutuya ${SILME_ONAYI} yaz.`,
  "sunucu-hazir-degil": "Hesap silme şu an çalışmıyor. info@pollangu.com adresine yazarsan biz sileriz.",
  basarisiz: "Hesabın silinemedi. Biraz sonra tekrar dene; olmazsa info@pollangu.com adresine yaz.",
  "sunucu-ulasilamadi": "Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.",
};
