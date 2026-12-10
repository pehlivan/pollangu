/** Sunucu oturumunun saf kuralları (çerez adı, süre, roller). Firebase'e bağımlı değildir, testlidir. */

/** Vercel/Firebase önbelleklerinin dokunmadığı alışılmış ad. */
export const OTURUM_CEREZI = "__session";

/** Firebase oturum çerezi en fazla 14 gün olabilir. */
export const OTURUM_SURESI_MS = 14 * 24 * 60 * 60 * 1000;

/** Oturum çerezi yalnızca son 5 dakikada yapılmış bir girişin kimlik belirteciyle üretilir. */
export const TAZE_GIRIS_SN = 5 * 60;

export const tazeGirisMi = (authTimeSn: number, simdiMs: number) => simdiMs / 1000 - authTimeSn <= TAZE_GIRIS_SN;

export const ROLLER = ["admin", "editor"] as const;
export type Rol = (typeof ROLLER)[number];

/** `ADMIN_EPOSTALARI` env değeri: virgülle ayrılmış e-postalar (büyük/küçük harf ve boşluk önemsiz). */
export const epostaListesi = (ham: string | undefined) =>
  (ham ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

/**
 * Rol önce Firebase özel talebinden (custom claim) `rol` okunur. Yoksa, e-postası doğrulanmış
 * ve `adminEpostalari` listesinde olan kullanıcı admin sayılır (ilk yöneticiyi Vercel env'inden
 * tanımlamak için; listeden çıkarınca rol de gider). Bilinmeyen değer → rol yok.
 */
export function rolOku(talepler: Record<string, unknown>, adminEpostalari: string[] = []): Rol | null {
  const r = talepler.rol;
  if (typeof r === "string" && (ROLLER as readonly string[]).includes(r)) return r as Rol;
  const e = talepler.email;
  if (talepler.email_verified === true && typeof e === "string" && adminEpostalari.includes(e.toLowerCase())) {
    return "admin";
  }
  return null;
}

/** Admin her şeyi, editör yalnızca içeriği yönetir. */
export function yetkiliMi(rol: Rol | null, gereken: Rol): boolean {
  if (!rol) return false;
  return rol === "admin" || rol === gereken;
}

export const cerezSecenekleri = (uretim: boolean) => ({
  httpOnly: true,
  secure: uretim,
  sameSite: "lax" as const,
  path: "/",
  maxAge: OTURUM_SURESI_MS / 1000,
});

export type OturumKullanicisi = { uid: string; eposta: string | null; ad: string | null; rol: Rol | null };

/**
 * E-posta/şifre ile açılan hesap, e-postası doğrulanmadan oturum açamaz (sahte/yanlış adreslerle
 * kayıt olmasın). Google gibi sağlayıcılar e-postayı zaten doğrulanmış verir.
 */
export function epostaDogrulanmisMi(talepler: Record<string, unknown>): boolean {
  const fb = talepler.firebase as { sign_in_provider?: unknown } | undefined;
  if (fb?.sign_in_provider !== "password") return true;
  return talepler.email_verified === true;
}
