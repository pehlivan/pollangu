"use client";

/**
 * Web push aboneliği (istemci). Firebase Messaging yalnız kullanıcı anahtara dokununca ya da
 * bildirimleri daha önce açmışsa yüklenir; misafir modu ve izin istemeyen kullanıcı etkilenmez.
 * Abonelik `users/{uid}/bildirim/ayar` belgesinde, bu cihazın kimliği altında durur.
 */
import { istemciBelirteci } from "@/app/giris/eylemler";
import { iosMu, VAPID_ANAHTARI, type OneriKaydi } from "@/lib/bildirim/bildirim";

const ACIK = "pl-bildirim"; // değer: aboneliğin sahibi uid
const CIHAZ = "pl-bildirim-cihaz";
const SON = "pl-bildirim-son"; // son yazılan FCM belirteci

export type Destek = "var" | "yok" | "ios-ana-ekran";
export type AcSonucu = "acik" | "reddedildi" | "desteklenmiyor" | "hata";

const yerel = {
  oku: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  yaz: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* depolama kapalı */
    }
  },
};

/** Bu tarayıcı web push gösterebilir mi? iPhone'da yalnız ana ekrandan açılınca. */
export function bildirimDestegi(): Destek {
  if (typeof window === "undefined") return "yok";
  const ios = iosMu(navigator.userAgent, navigator.maxTouchPoints);
  const anaEkran =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (ios && !anaEkran) return "ios-ana-ekran";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "yok";
  return "var";
}

/** Bu cihazda bu hesap için bildirimler açık mı? */
export function bildirimAcikMi(uid: string): boolean {
  return yerel.oku(ACIK) === uid && typeof Notification !== "undefined" && Notification.permission === "granted";
}

export const izinReddedildiMi = () => typeof Notification !== "undefined" && Notification.permission === "denied";

function cihazKimligi(): string {
  let c = yerel.oku(CIHAZ);
  if (!c || !/^[a-z0-9]{12}$/.test(c)) {
    const harf = "abcdefghijklmnopqrstuvwxyz0123456789";
    const r = crypto.getRandomValues(new Uint8Array(12));
    c = Array.from(r, (b) => harf[b % harf.length]).join("");
    yerel.yaz(CIHAZ, c);
  }
  return c;
}

/** Firebase'i yükler ve (gerekirse) bu hesapla oturum açar. */
async function firebase(uid: string) {
  const [fs, { signInWithCustomToken }, m, { firebaseAuth, firebaseDb, firebaseUygulamasi }] = await Promise.all([
    import("firebase/firestore"),
    import("firebase/auth"),
    import("firebase/messaging"),
    import("@/lib/firebase/istemci"),
  ]);
  const auth = firebaseAuth();
  await auth.authStateReady();
  if (auth.currentUser?.uid !== uid) {
    const belirtec = await istemciBelirteci();
    if (!belirtec) throw new Error("belirtec-yok");
    await signInWithCustomToken(auth, belirtec);
  }
  const belge = fs.doc(firebaseDb(), "users", uid, "bildirim", "ayar");
  return { fs, m, belge, uygulama: firebaseUygulamasi() };
}

async function belirtecAl(uid: string) {
  const kayit = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  const f = await firebase(uid);
  if (!(await f.m.isSupported())) return null;
  const t = await f.m.getToken(f.m.getMessaging(f.uygulama), {
    vapidKey: VAPID_ANAHTARI,
    serviceWorkerRegistration: kayit,
  });
  return { ...f, t };
}

/** Anahtar açılınca: izin ister (yalnız bu dokunuşla), belirteci alır ve hesaba yazar. */
export async function bildirimAc(uid: string): Promise<AcSonucu> {
  if (bildirimDestegi() !== "var") return "desteklenmiyor";
  // İzin isteği ilk iş: Safari, dokunuştan sonra beklenen başka bir işten sonra istenen izni reddeder.
  const izin = await Notification.requestPermission();
  if (izin !== "granted") return "reddedildi";
  try {
    const s = await belirtecAl(uid);
    if (!s?.t) return "desteklenmiyor";
    await s.fs.setDoc(s.belge, { c: { [cihazKimligi()]: { t: s.t, z: Date.now() } } }, { merge: true });
    yerel.yaz(ACIK, uid);
    yerel.yaz(SON, s.t);
    return "acik";
  } catch (e) {
    console.error("bildirimAc", (e as Error).message);
    return "hata";
  }
}

/** Anahtar kapatılınca (ve çıkışta): bu cihazın aboneliği hesaptan ve FCM'den silinir. */
export async function bildirimKapat(uid: string): Promise<void> {
  yerel.yaz(ACIK, null);
  yerel.yaz(SON, null);
  try {
    const f = await firebase(uid);
    await f.fs.updateDoc(f.belge, { [`c.${cihazKimligi()}`]: f.fs.deleteField() }).catch(() => {});
    if (await f.m.isSupported()) await f.m.deleteToken(f.m.getMessaging(f.uygulama)).catch(() => {});
  } catch (e) {
    console.error("bildirimKapat", (e as Error).message);
  }
}

/**
 * Uygulama açılınca: bildirimler açıksa belirteç değişmişse hesaba yeniden yazılır; izin
 * tarayıcı ayarlarından geri alındıysa abonelik silinir. Hiç açılmamışsa hiçbir şey yüklenmez.
 */
export async function bildirimTazele(uid: string): Promise<void> {
  if (yerel.oku(ACIK) !== uid || bildirimDestegi() !== "var") return;
  if (Notification.permission !== "granted") return bildirimKapat(uid);
  try {
    const s = await belirtecAl(uid);
    if (!s?.t || s.t === yerel.oku(SON)) return;
    await s.fs.setDoc(s.belge, { c: { [cihazKimligi()]: { t: s.t, z: Date.now() } } }, { merge: true });
    yerel.yaz(SON, s.t);
  } catch (e) {
    console.error("bildirimTazele", (e as Error).message);
  }
}

/** Çıkıştan önce: bu cihaz önceki hesabın bildirimlerini almaya devam etmesin. */
export async function cikistaBildirimKapat(): Promise<void> {
  const uid = yerel.oku(ACIK);
  if (uid) await bildirimKapat(uid);
}

const ONERI = "pl-bildirim-oneri"; // {"g": gün numarası, "n": kaç kez "Şimdi değil" dendi}

/** Öneri kartı için "Şimdi değil" kaydı (bozuksa yok sayılır). */
export function oneriRedOku(): OneriKaydi | null {
  try {
    const v = JSON.parse(yerel.oku(ONERI) ?? "null") as OneriKaydi | null;
    return v && typeof v.g === "number" && typeof v.n === "number" ? v : null;
  } catch {
    return null;
  }
}

export function oneriErtele(gun: number) {
  yerel.yaz(ONERI, JSON.stringify({ g: gun, n: (oneriRedOku()?.n ?? 0) + 1 }));
}

export const izinDurumu = (): "default" | "granted" | "denied" =>
  typeof Notification === "undefined" ? "default" : Notification.permission;
