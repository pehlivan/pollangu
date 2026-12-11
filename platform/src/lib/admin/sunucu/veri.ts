import "server-only";
import type { UserRecord } from "firebase-admin/auth";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { PAKETLER } from "@/lib/icerik/paketler";
import { icerikDizini, ozetCikar, type HamKullanici, type IcerikDizini, type KullaniciOzeti } from "../ozet";

/**
 * Panelin kullanıcı verisi. Firebase Auth listesi, `users` belgeleri, beceri istatistikleri ve
 * yönetici etiketleri sunucuda (firebase-admin) okunur ve 5 dakika bellekte tutulur; her sayfa
 * açılışında Firebase'den yeniden çekilmez. "Yenile" düğmesi önbelleği boşaltır.
 *
 * Ölçek notu: tek seferde tüm kullanıcıları okur (birkaç bin kullanıcıya kadar uygun). Kullanıcı
 * sayısı on binleri geçerse günlük özet belgesi üreten zamanlanmış bir işe geçilmeli.
 */

export type Anlik = { zaman: number; kullanicilar: KullaniciOzeti[]; dizin: IcerikDizini };

const SURE_MS = 5 * 60 * 1000;
let onbellek: { zaman: number; veri: Promise<Anlik> } | null = null;
let dizin: IcerikDizini | null = null;

export const icerik = () => (dizin ??= icerikDizini(PAKETLER["tr>en"]!));

export function onbellegiBosalt() {
  onbellek = null;
}

const ms = (t: string | undefined | null) => {
  const n = t ? Date.parse(t) : NaN;
  return Number.isFinite(n) ? n : null;
};

async function topla(): Promise<Anlik> {
  const auth = adminAuth();
  const db = adminDb();
  if (!auth || !db) throw new Error("servis-hesabi-yok");

  const kayitlar: UserRecord[] = [];
  let sayfa: string | undefined;
  do {
    const s = await auth.listUsers(1000, sayfa);
    kayitlar.push(...s.users);
    sayfa = s.pageToken;
  } while (sayfa);

  const [belgeler, istatlar, notlar] = await Promise.all([
    db.collection("users").get(),
    db.collectionGroup("istat").get(),
    db.collection("adminNotlar").select("etiketler").get(),
  ]);
  const belge = new Map(belgeler.docs.map((d) => [d.id, d]));
  const istat = new Map<string, unknown>();
  for (const d of istatlar.docs) {
    const sahip = d.ref.parent.parent;
    if (d.id === "gunluk" && sahip?.parent.id === "users") istat.set(sahip.id, d.get("g"));
  }
  const etiket = new Map<string, string[]>();
  for (const d of notlar.docs) {
    const e = d.get("etiketler");
    if (Array.isArray(e))
      etiket.set(
        d.id,
        e.filter((x): x is string => typeof x === "string"),
      );
  }

  const simdi = Date.now();
  const dz = icerik();
  const kullanicilar = kayitlar.map((u) => {
    const b = belge.get(u.uid);
    const rol = u.customClaims?.rol;
    const ham: HamKullanici = {
      uid: u.uid,
      eposta: u.email ?? null,
      ad: u.displayName ?? null,
      dogrulandi: u.emailVerified,
      devreDisi: u.disabled,
      saglayicilar: u.providerData.map((p) => p.providerId),
      olusturma: ms(u.metadata.creationTime),
      sonGiris: ms(u.metadata.lastSignInTime),
      sonYenileme: ms(u.metadata.lastRefreshTime),
      rol: typeof rol === "string" ? rol : null,
      belge: b ? (b.data() as Record<string, unknown>) : null,
      belgeGuncelleme: b?.updateTime ? b.updateTime.toMillis() : null,
      istat: istat.get(u.uid) ?? null,
      etiketler: etiket.get(u.uid) ?? [],
    };
    return ozetCikar(ham, dz, simdi);
  });
  return { zaman: simdi, kullanicilar, dizin: dz };
}

/** Önbellekteki ya da yeni toplanan veri. Servis hesabı yoksa hata fırlatır. */
export function kullaniciVerisi(): Promise<Anlik> {
  if (onbellek && Date.now() - onbellek.zaman < SURE_MS) return onbellek.veri;
  const veri = topla();
  onbellek = { zaman: Date.now(), veri };
  veri.catch(() => {
    if (onbellek?.veri === veri) onbellek = null;
  });
  return veri;
}
