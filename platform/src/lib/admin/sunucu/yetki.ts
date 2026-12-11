import "server-only";
import { yetkiliMi, type OturumKullanicisi } from "@/lib/oturum/kurallar";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";

/**
 * Yönetici paneli yetkisi: her sayfa ve her Server Action bunu kendisi çağırır
 * (yalnızca arayüzdeki kontrole ya da düzene güvenilmez). Kullanıcı verisi yalnızca `admin` rolüne açıktır.
 */
export type AdminDurumu =
  | { tur: "giris-yok" }
  | { tur: "yetki-yok"; kullanici: OturumKullanicisi }
  | { tur: "admin"; kullanici: OturumKullanicisi };

export async function adminDurumu(): Promise<AdminDurumu> {
  const k = await oturumKullanicisi();
  if (!k) return { tur: "giris-yok" };
  if (!yetkiliMi(k.rol, "admin")) return { tur: "yetki-yok", kullanici: k };
  return { tur: "admin", kullanici: k };
}

/** Server Action'lar için: admin değilse hata fırlatır. */
export async function adminZorunlu(): Promise<OturumKullanicisi> {
  const d = await adminDurumu();
  if (d.tur !== "admin") throw new Error("Yetkisiz işlem");
  return d.kullanici;
}
