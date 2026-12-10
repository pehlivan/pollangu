import "server-only";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin";
import { epostaListesi, OTURUM_CEREZI, rolOku, type OturumKullanicisi } from "./kurallar";

/**
 * İstekteki oturum çerezini doğrular. Giriş yoksa, çerez geçersizse/iptal edildiyse
 * ya da sunucuda servis hesabı tanımlı değilse `null` döner.
 * `cookies()` okuduğu için çağıran bileşen bir `<Suspense>` sınırının içinde olmalıdır.
 */
export async function oturumKullanicisi(): Promise<OturumKullanicisi | null> {
  const cerez = (await cookies()).get(OTURUM_CEREZI)?.value;
  if (!cerez) return null;
  const auth = adminAuth();
  if (!auth) return null;
  try {
    const t = await auth.verifySessionCookie(cerez, true);
    return {
      uid: t.uid,
      eposta: t.email ?? null,
      ad: typeof t.name === "string" ? t.name : null,
      rol: rolOku(t, epostaListesi(process.env.ADMIN_EPOSTALARI)),
    };
  } catch {
    return null;
  }
}

export const sunucuOturumuHazirMi = () => adminAuth() !== null;
