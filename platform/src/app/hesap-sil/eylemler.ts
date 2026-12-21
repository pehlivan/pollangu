"use server";

import { cookies } from "next/headers";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { silmeOnayiGecerli, type SilmeSonucu } from "@/lib/hesap/silme";
import { OTURUM_CEREZI } from "@/lib/oturum/kurallar";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";

/**
 * Girişli kullanıcının hesabını ve bütün verisini siler: `users/{uid}` ve alt koleksiyonları
 * (ilerleme, istatistik, Kelime Bahçem, rozetler, sınav, lig ayarı, bildirim kaydı), yönetici notu
 * ve Firebase Auth hesabı. Geri alınamaz. Kimlik yalnız httpOnly oturum çerezinden gelir;
 * Server Action olduğu için başka kökenden çağrılamaz.
 */
export async function hesabiSil(onay: string): Promise<SilmeSonucu> {
  if (!silmeOnayiGecerli(onay)) return { tamam: false, hata: "onay" };
  const auth = adminAuth();
  const db = adminDb();
  if (!auth || !db) return { tamam: false, hata: "sunucu-hazir-degil" };
  const k = await oturumKullanicisi();
  if (!k) return { tamam: false, hata: "giris-yok" };
  try {
    await db.recursiveDelete(db.collection("users").doc(k.uid));
    await db.collection("adminNotlar").doc(k.uid).delete();
    await auth.deleteUser(k.uid).catch((e: { code?: string }) => {
      if (e.code !== "auth/user-not-found") throw e;
    });
    (await cookies()).delete(OTURUM_CEREZI);
    console.info("[hesap] silindi");
    return { tamam: true };
  } catch (e) {
    console.error("[hesap] silinemedi:", (e as { code?: string }).code ?? (e as Error).message);
    return { tamam: false, hata: "basarisiz" };
  }
}
