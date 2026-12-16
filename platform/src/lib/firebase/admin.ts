import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { adminAyariOku } from "./ayarlar";

const AD = "pollangu-sunucu";

function uygulama(): App | null {
  if (getApps().some((a) => a.name === AD)) return getApp(AD);
  const ayar = adminAyariOku(process.env);
  if (!ayar) return null;
  return initializeApp({ credential: cert(ayar), projectId: ayar.projectId }, AD);
}

/** Servis hesabı tanımlı değilse `null`: çağıran taraf oturumu kapalı saymalıdır. */
export function adminAuth(): Auth | null {
  const u = uygulama();
  return u ? getAuth(u) : null;
}

/** Sunucu Firestore'u (güvenlik kurallarını atlar): yalnızca yetkisi doğrulanmış sunucu kodu kullanır. */
export function adminDb(): Firestore | null {
  const u = uygulama();
  return u ? getFirestore(u) : null;
}

/** Firebase Cloud Messaging (web push gönderimi). Servis hesabı yoksa `null`. */
export function adminMessaging(): Messaging | null {
  const u = uygulama();
  return u ? getMessaging(u) : null;
}
