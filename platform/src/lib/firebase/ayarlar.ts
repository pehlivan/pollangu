/**
 * Firebase ayarlarını ortam değişkenlerinden okuyan saf yardımcılar.
 * Web (istemci) ayarı herkese açıktır; güvenlik Firestore kurallarındadır.
 * Servis hesabı (admin) değerleri ise gizlidir ve yalnızca sunucu ortamında (Vercel env) durur.
 */

export type IstemciAyari = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  messagingSenderId: string;
  appId: string;
};

/** pollangu-397ec projesinin herkese açık web ayarı (eski sitedeki `FB` ile aynı). Env verilmezse bu kullanılır. */
export const VARSAYILAN_ISTEMCI_AYARI: IstemciAyari = {
  apiKey: "AIzaSyByQMkhfg_sZThBPrKSEM0U9nP2XvgWoVQ",
  authDomain: "pollangu-397ec.firebaseapp.com",
  projectId: "pollangu-397ec",
  messagingSenderId: "205086310735",
  appId: "1:205086310735:web:ed9e2b955507a37abe453a",
};

type Ham = Record<string, string | undefined>;

const dolu = (d: string | undefined) => (d && d.trim() ? d.trim() : undefined);

export function istemciAyariOku(env: Ham): IstemciAyari {
  const v = VARSAYILAN_ISTEMCI_AYARI;
  return {
    apiKey: dolu(env.NEXT_PUBLIC_FIREBASE_API_KEY) ?? v.apiKey,
    authDomain: dolu(env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN) ?? v.authDomain,
    projectId: dolu(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) ?? v.projectId,
    messagingSenderId: dolu(env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID) ?? v.messagingSenderId,
    appId: dolu(env.NEXT_PUBLIC_FIREBASE_APP_ID) ?? v.appId,
  };
}

export type AdminAyari = { projectId: string; clientEmail: string; privateKey: string };

/**
 * Servis hesabı ayarı. Üç değerden biri eksikse `null` döner (ör. yerelde ya da CI'da);
 * bu durumda sunucu oturumu kapalıdır ve site misafir modunda çalışmaya devam eder.
 */
export function adminAyariOku(env: Ham): AdminAyari | null {
  const projectId = dolu(env.FIREBASE_PROJECT_ID);
  const clientEmail = dolu(env.FIREBASE_CLIENT_EMAIL);
  const ham = dolu(env.FIREBASE_PRIVATE_KEY);
  if (!projectId || !clientEmail || !ham) return null;
  // Vercel'e tek satır yapıştırılan anahtarda satır sonları "\n" olarak gelir; tırnaklı yapıştırma da olur.
  const privateKey = ham.replace(/^"|"$/g, "").replace(/\\n/g, "\n");
  return { projectId, clientEmail, privateKey };
}
