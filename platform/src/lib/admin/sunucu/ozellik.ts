import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import type { KullaniciKaydi } from "../ozellikKullanimi";

/**
 * "Özellik kullanımı" için kullanıcı kayıtları: `users` (yalnız done), `istat/gunluk`, `rozet/kayit`,
 * `sinav/yds`. Kimlik yalnız birleştirmek için kullanılır, sonuca girmez. 5 dakika bellekte tutulur.
 * Çağıran yetkiyi önce doğrulamış olmalı (AdminKapisi).
 */
const SURE_MS = 5 * 60 * 1000;
let onbellek: { zaman: number; veri: Promise<KullaniciKaydi[]> } | null = null;

async function topla(): Promise<KullaniciKaydi[]> {
  const db = adminDb();
  if (!db) throw new Error("servis-hesabi-yok");
  const [users, istat, rozet, sinav] = await Promise.all([
    db.collection("users").select("done").get(),
    db.collectionGroup("istat").get(),
    db.collectionGroup("rozet").get(),
    db.collectionGroup("sinav").get(),
  ]);
  const kayit = new Map<string, KullaniciKaydi>();
  const al = (uid: string) => {
    let k = kayit.get(uid);
    if (!k) kayit.set(uid, (k = {}));
    return k;
  };
  for (const d of users.docs) al(d.id).done = (d.get("done") as KullaniciKaydi["done"]) ?? {};
  const sahibi = (ref: FirebaseFirestore.DocumentReference) => {
    const u = ref.parent.parent;
    return u?.parent.id === "users" ? u.id : null;
  };
  for (const d of istat.docs) {
    const u = sahibi(d.ref);
    if (u && d.id === "gunluk") al(u).istat = d.get("g") as KullaniciKaydi["istat"];
  }
  for (const d of rozet.docs) {
    const u = sahibi(d.ref);
    if (u && d.id === "kayit") al(u).rozet = d.data() as KullaniciKaydi["rozet"];
  }
  for (const d of sinav.docs) {
    const u = sahibi(d.ref);
    if (u && d.id === "yds") al(u).sinav = { z: d.get("z") as NonNullable<KullaniciKaydi["sinav"]>["z"] };
  }
  return [...kayit.values()];
}

export function ozellikKayitlari(): Promise<KullaniciKaydi[]> {
  if (!onbellek || Date.now() - onbellek.zaman > SURE_MS) {
    const veri = topla();
    onbellek = { zaman: Date.now(), veri };
    veri.catch(() => (onbellek = null));
  }
  return onbellek.veri;
}
