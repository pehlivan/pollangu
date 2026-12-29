"use server";

import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin";
import { oturumKullanicisi } from "@/lib/oturum/sunucu";
import {
  cerezSecenekleri,
  epostaDogrulanmisMi,
  OTURUM_CEREZI,
  OTURUM_SURESI_MS,
  tazeGirisMi,
} from "@/lib/oturum/kurallar";

export type EylemSonucu = { tamam: true } | { tamam: false; hata: string };

/**
 * İstemcide Firebase ile giriş yapıldıktan sonra kimlik belirteci (ID token) buraya gelir;
 * sunucu onu doğrular ve httpOnly oturum çerezine çevirir.
 * Server Action olduğu için Next.js başka kökenden gelen çağrıları reddeder (CSRF koruması).
 */
export async function oturumAc(idToken: string): Promise<EylemSonucu> {
  const auth = adminAuth();
  if (!auth) return { tamam: false, hata: "sunucu-hazir-degil" };
  if (typeof idToken !== "string" || idToken.length > 4096) return { tamam: false, hata: "gecersiz" };
  try {
    const t = await auth.verifyIdToken(idToken, true);
    if (!tazeGirisMi(t.auth_time, Date.now())) {
      console.warn("[giris] oturumAc: eski giriş", { saglayici: t.firebase?.sign_in_provider });
      return { tamam: false, hata: "eski-giris" };
    }
    if (!epostaDogrulanmisMi(t)) return { tamam: false, hata: "eposta-dogrulanmadi" };
    const cerez = await auth.createSessionCookie(idToken, { expiresIn: OTURUM_SURESI_MS });
    (await cookies()).set(OTURUM_CEREZI, cerez, cerezSecenekleri(process.env.NODE_ENV === "production"));
    return { tamam: true };
  } catch (e) {
    // Vercel günlüğünde nedeni görülsün (belirteç ya da kişisel veri yazılmaz).
    console.error("[giris] oturumAc başarısız:", (e as { code?: string }).code ?? (e as Error).message);
    return { tamam: false, hata: "gecersiz" };
  }
}

/**
 * İstemcide giriş başarısız olunca kodu Vercel günlüğüne düşürür; "giremedim" şikâyetlerinin
 * nedenini görebilmek için. Yalnız hata kodu ve kaba tarayıcı türü yazılır.
 */
export async function girisHatasiBildir(kod: string, tarayici: string): Promise<void> {
  const temiz = (s: unknown, n: number) =>
    typeof s === "string" ? s.replace(/[^\w/.:()[\] -]/g, "").slice(0, n) : "?";
  console.warn("[giris] istemci hatası:", temiz(kod, 200), "|", temiz(tarayici, 40));
}

/** Çerezi siler ve kullanıcının tüm oturumlarını (diğer cihazlar dahil) iptal eder. */
export async function oturumKapat(): Promise<void> {
  const depo = await cookies();
  const cerez = depo.get(OTURUM_CEREZI)?.value;
  depo.delete(OTURUM_CEREZI);
  const auth = adminAuth();
  if (!cerez || !auth) return;
  try {
    const t = await auth.verifySessionCookie(cerez);
    await auth.revokeRefreshTokens(t.uid);
  } catch {
    // Çerez zaten geçersiz: silinmesi yeterli.
  }
}

export type OturumOzeti = { uid: string; ad: string | null; eposta: string | null } | null;

/** Öğrenme uygulaması (statik sayfa) girişli olup olmadığını buradan öğrenir. */
export async function oturumOzeti(): Promise<OturumOzeti> {
  const k = await oturumKullanicisi();
  return k ? { uid: k.uid, ad: k.ad, eposta: k.eposta } : null;
}

/**
 * Sunucu oturumu var ama tarayıcıdaki Firebase girişi yoksa (ör. tarayıcı verisi silindi),
 * istemcinin aynı hesapla Firestore'a erişebilmesi için kısa ömürlü özel belirteç üretir.
 */
export async function istemciBelirteci(): Promise<string | null> {
  const k = await oturumKullanicisi();
  const auth = adminAuth();
  if (!k || !auth) return null;
  try {
    return await auth.createCustomToken(k.uid);
  } catch {
    return null;
  }
}
