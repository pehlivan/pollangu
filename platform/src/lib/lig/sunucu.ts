import "server-only";
import { adminDb } from "@/lib/firebase/admin";
import { kullaniciVerisi } from "@/lib/admin/sunucu/veri";
import { gunNoTz } from "@/lib/admin/zaman";
import {
  gecmisHaftaBaslari,
  haftaBasi,
  haftaSirasi,
  haftalikXp,
  haftaTablosu,
  ligAyarCoz,
  siralamaKur,
  type HaftaSirasi,
  type HaftaTablosu,
  type LigAyari,
  type LigTuru,
  type LigVerisi,
} from "./lig";

/**
 * Lig verisi sunucuda (firebase-admin) kurulur: kullanıcı belgeleri yönetici paneliyle aynı
 * önbellekten (5 dk) gelir, lig ayarları (`users/{uid}/lig/ayar`) da 5 dk tutulur.
 * İstemciye yalnız ilk 10'un adı/avatarı ve herkesin sıra hesabı için çıplak değerleri gider.
 */

const SURE_MS = 5 * 60 * 1000;
let onbellek: { zaman: number; veri: Promise<Lig> } | null = null;

/** `gecmis`: biten son haftaların tabloları (lig rozetleri ve özet kartı; yeniden eskiye). */
type Lig = { veri: LigVerisi; kisi: Map<string, Record<LigTuru, number>>; gecmis: HaftaTablosu[] };

async function ayarlar(): Promise<Map<string, LigAyari>> {
  const db = adminDb();
  const m = new Map<string, LigAyari>();
  if (!db) return m;
  const s = await db.collectionGroup("lig").get();
  for (const d of s.docs) {
    const sahip = d.ref.parent.parent;
    if (d.id === "ayar" && sahip?.parent.id === "users") m.set(sahip.id, ligAyarCoz(d.data()));
  }
  return m;
}

async function topla(): Promise<Lig> {
  const [anlik, ayar] = await Promise.all([kullaniciVerisi(), ayarlar().catch(() => new Map<string, LigAyari>())]);
  const bugun = gunNoTz(Date.now());
  const kisi = new Map<string, Record<LigTuru, number>>();
  const girdiler = anlik.kullanicilar
    .filter((o) => o.bulut)
    .map((o) => {
      const deger = { hafta: haftalikXp(o.istat, bugun), seri: o.seri, cicek: o.cicek };
      const a = ayar.get(o.uid) ?? {};
      if (!a.g) kisi.set(o.uid, deger);
      return { uid: o.uid, ad: o.ad, ayar: a, deger };
    });
  const bulut = anlik.kullanicilar
    .filter((o) => o.bulut)
    .map((o) => ({ uid: o.uid, gizli: !!ayar.get(o.uid)?.g, istat: o.istat }));
  const gecmis = gecmisHaftaBaslari(bugun).map((bas) => haftaTablosu(bulut, bas));
  return { veri: siralamaKur(girdiler, haftaBasi(bugun), anlik.zaman), kisi, gecmis };
}

function lig(): Promise<Lig> {
  if (onbellek && Date.now() - onbellek.zaman < SURE_MS) return onbellek.veri;
  const veri = topla();
  onbellek = { zaman: Date.now(), veri };
  veri.catch(() => {
    if (onbellek?.veri === veri) onbellek = null;
  });
  return veri;
}

/** Lig tabloları ve (varsa) kullanıcının sunucudaki değerleri. Servis hesabı yoksa hata fırlatır. */
export async function ligVerisi(uid: string | null) {
  const l = await lig();
  return { veri: l.veri, benimSunucuDegerim: uid ? (l.kisi.get(uid) ?? null) : null };
}

/** Kullanıcının biten son haftalardaki sırası (yeniden eskiye). Servis hesabı yoksa hata fırlatır. */
export async function ligGecmisi(uid: string): Promise<HaftaSirasi[]> {
  const l = await lig();
  return l.gecmis.map((t) => haftaSirasi(t, uid));
}

/** Biten son haftaların tabloları (pazartesi rozet bildirimi için). Servis hesabı yoksa hata fırlatır. */
export async function gecmisTablolar(): Promise<HaftaTablosu[]> {
  return (await lig()).gecmis;
}
