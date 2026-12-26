import "server-only";
import { FieldPath, FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";
import { trGunu, type OlcumGunu } from "@/lib/olcum/olcum";
import { adminDb } from "@/lib/firebase/admin";
import type { OturumKullanicisi } from "@/lib/oturum/kurallar";
import { islemKaydiSiniri, profilKayitKimligi } from "../saklama";
import type { Kampanya, KullaniciNotlari, Segment, IslemKaydi } from "../yonetimTipleri";

/**
 * Yönetici verisi (notlar, etiketler, segmentler, kampanyalar, işlem kaydı). Bu koleksiyonlar
 * Firestore kurallarında istemciye tamamen kapalıdır; yalnızca burada, firebase-admin ile okunur/yazılır.
 * Çağıranlar önce `adminZorunlu()` / `adminDurumu()` ile yetkiyi doğrulamış olmalıdır.
 */

function db(): Firestore {
  const d = adminDb();
  if (!d) throw new Error("servis-hesabi-yok");
  return d;
}

const NOTLAR = "adminNotlar";
const SEGMENTLER = "adminSegmentler";
const KAMPANYALAR = "adminKampanyalar";
const KAYIT = "adminKayit";

/** Önemli yönetici işlemlerini kaydeder (kim, ne zaman, ne yaptı). Kayıt yazılamazsa işlem yine de sürer. */
export async function islemKaydet(
  admin: OturumKullanicisi,
  islem: string,
  hedef?: string | null,
  ayrinti?: Record<string, string | number | boolean | null>,
) {
  try {
    await db()
      .collection(KAYIT)
      .add({
        zaman: FieldValue.serverTimestamp(),
        adminUid: admin.uid,
        adminEposta: admin.eposta,
        islem,
        hedef: hedef ?? null,
        ayrinti: ayrinti ?? null,
      });
  } catch (e) {
    console.error("islemKaydet", e);
  }
}

/**
 * Profil görüntüleme kaydı: sayfa aynı istekte ya da form eyleminden sonra yeniden çizilince iki kez
 * yazılmasın diye aynı yönetici + kişi için 10 dakikalık dilimde tek belge (sabit kimlik, `create`).
 */
export async function profilGoruntulemeKaydet(admin: OturumKullanicisi, uid: string, simdi = Date.now()) {
  try {
    await db()
      .collection(KAYIT)
      .doc(profilKayitKimligi(admin.uid, uid, simdi))
      .create({
        zaman: FieldValue.serverTimestamp(),
        adminUid: admin.uid,
        adminEposta: admin.eposta,
        islem: "profil-goruntule",
        hedef: uid,
        ayrinti: null,
      });
  } catch (e) {
    // Aynı dilimde zaten yazılmış (ALREADY_EXISTS, kod 6) beklenen durum.
    if ((e as { code?: unknown }).code !== 6) console.error("profilGoruntulemeKaydet", e);
  }
}

/** Saklama süresi (2 yıl) dolan işlem kayıtlarını siler; silinen sayısını verir. Sabah cron'unda çalışır. */
export async function eskiIslemKayitlariniSil(simdi = Date.now()): Promise<number> {
  const sinir = Timestamp.fromMillis(islemKaydiSiniri(simdi));
  let toplam = 0;
  for (let tur = 0; tur < 10; tur++) {
    const s = await db().collection(KAYIT).where("zaman", "<", sinir).limit(400).get();
    if (s.empty) break;
    const yigin = db().batch();
    s.docs.forEach((d) => yigin.delete(d.ref));
    await yigin.commit();
    toplam += s.size;
    if (s.size < 400) break;
  }
  return toplam;
}

export async function islemKayitlari(sinir = 200): Promise<IslemKaydi[]> {
  const s = await db().collection(KAYIT).orderBy("zaman", "desc").limit(sinir).get();
  return s.docs.map((d) => ({
    id: d.id,
    zaman: d.get("zaman")?.toMillis?.() ?? null,
    adminEposta: d.get("adminEposta") ?? null,
    islem: String(d.get("islem") ?? ""),
    hedef: d.get("hedef") ?? null,
    ayrinti: (d.get("ayrinti") as IslemKaydi["ayrinti"]) ?? null,
  }));
}

export async function notlariOku(uid: string): Promise<KullaniciNotlari> {
  const d = await db().collection(NOTLAR).doc(uid).get();
  return {
    etiketler: (d.get("etiketler") as string[] | undefined) ?? [],
    notlar: ((d.get("notlar") as KullaniciNotlari["notlar"] | undefined) ?? [])
      .slice()
      .sort((a, b) => b.zaman - a.zaman),
  };
}

export async function notEkle(uid: string, metin: string, yazan: string | null) {
  await db()
    .collection(NOTLAR)
    .doc(uid)
    .set(
      { notlar: FieldValue.arrayUnion({ id: crypto.randomUUID(), metin, zaman: Date.now(), yazan }) },
      { merge: true },
    );
}

export async function notSil(uid: string, notId: string) {
  const ref = db().collection(NOTLAR).doc(uid);
  await db().runTransaction(async (t) => {
    const d = await t.get(ref);
    const notlar = ((d.get("notlar") as KullaniciNotlari["notlar"] | undefined) ?? []).filter((n) => n.id !== notId);
    t.set(ref, { notlar }, { merge: true });
  });
}

export async function etiketleriYaz(uid: string, etiketler: string[]) {
  await db().collection(NOTLAR).doc(uid).set({ etiketler }, { merge: true });
}

export async function segmentler(): Promise<Segment[]> {
  const s = await db().collection(SEGMENTLER).orderBy("zaman", "desc").get();
  return s.docs.map((d) => ({
    id: d.id,
    ad: String(d.get("ad") ?? ""),
    aciklama: String(d.get("aciklama") ?? ""),
    filtre: (d.get("filtre") as Record<string, string>) ?? {},
    olusturan: d.get("olusturan") ?? null,
    zaman: d.get("zaman") ?? 0,
  }));
}

export async function segmentEkle(s: Omit<Segment, "id">) {
  return (await db().collection(SEGMENTLER).add(s)).id;
}

export async function segmentSil(id: string) {
  await db().collection(SEGMENTLER).doc(id).delete();
}

export async function kampanyalar(): Promise<Kampanya[]> {
  const s = await db().collection(KAMPANYALAR).orderBy("olusturma", "desc").get();
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Kampanya, "id">) }));
}

export async function kampanyaYaz(id: string | null, k: Omit<Kampanya, "id">) {
  const c = db().collection(KAMPANYALAR);
  if (id) {
    await c.doc(id).set(k);
    return id;
  }
  return (await c.add(k)).id;
}

export async function kampanyaSil(id: string) {
  await db().collection(KAMPANYALAR).doc(id).delete();
}

/** Huni sayacının son `gun` günü (`olcum/{YYYY-AA-GG}`, bkz. lib/olcum). */
export async function olcumGunleri(gun: number): Promise<OlcumGunu[]> {
  const bas = trGunu(new Date(Date.now() - (gun - 1) * 86_400_000));
  const s = await db().collection("olcum").where(FieldPath.documentId(), ">=", bas).get();
  return s.docs.map((d) => ({
    gun: d.id,
    s: (d.get("s") as Record<string, number> | undefined) ?? {},
    k: (d.get("k") as Record<string, number> | undefined) ?? {},
  }));
}
