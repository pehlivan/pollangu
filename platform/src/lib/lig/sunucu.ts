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
  type LigSatiri,
  type LigTablosu,
} from "./lig";
import { gorunenAd, haftaKazananlari, haftaXp } from "./lig";
import { VARSAYILAN_AVATAR } from "./avatarlar";
import {
  grupDuzeniCoz,
  kademeDurumu,
  kademeKaydiCoz,
  yukselenSayisi,
  degisimYonu,
  type GrupDuzeni,
  type KademeBilgisi,
  type KademeDurumu,
  type KademeKaydi,
} from "./kademe";
import { ozellikAcik } from "@/lib/ayar/ozellikler";
import { gonderimOrtamiUygunMu } from "@/lib/bildirim/bildirim";

/**
 * Lig verisi sunucuda (firebase-admin) kurulur: kullanıcı belgeleri yönetici paneliyle aynı
 * önbellekten (5 dk) gelir, lig ayarları (`users/{uid}/lig/ayar`) da 5 dk tutulur.
 * İstemciye yalnız ilk 10'un adı/avatarı ve herkesin sıra hesabı için çıplak değerleri gider.
 */

const SURE_MS = 5 * 60 * 1000;
let onbellek: { zaman: number; veri: Promise<Lig> } | null = null;

/** `gecmis`: biten son haftaların tabloları (lig rozetleri ve özet kartı; yeniden eskiye). */
type Lig = {
  veri: LigVerisi;
  kisi: Map<string, Record<LigTuru, number>>;
  gecmis: HaftaTablosu[];
  /** Geçen haftanın ilk 3'ü (ad, avatar, o haftanın XP'si) ve oyuncu sayısı. */
  gecenHafta: { kazananlar: LigSatiri[]; oyuncu: number } | null;
  /** Kademeli lig (bayrak kapalıysa ya da hesaplanamadıysa yok). */
  kademe?: { durum: KademeDurumu; satir: Map<string, LigSatiri> };
};

type LigBelgeleri = { ayar: Map<string, LigAyari>; kademe: Map<string, KademeKaydi> };

async function ligBelgeleri(): Promise<LigBelgeleri> {
  const db = adminDb();
  const m: LigBelgeleri = { ayar: new Map(), kademe: new Map() };
  if (!db) return m;
  const s = await db.collectionGroup("lig").get();
  for (const d of s.docs) {
    const sahip = d.ref.parent.parent;
    if (sahip?.parent.id !== "users") continue;
    if (d.id === "ayar") m.ayar.set(sahip.id, ligAyarCoz(d.data()));
    if (d.id === "kademe") {
      const k = kademeKaydiCoz(d.data());
      if (k) m.kademe.set(sahip.id, k);
    }
  }
  return m;
}

/** Haftanın kayıtlı grup düzeni (`ligKademe/{hafta}`). */
async function duzenOku(hafta: number): Promise<GrupDuzeni | undefined> {
  const db = adminDb();
  if (!db) return undefined;
  return grupDuzeniCoz((await db.collection("ligKademe").doc(String(hafta)).get()).data());
}

/**
 * Kademe durumunu kurar; production'da bu haftanın düzenini ve geçiş kayıtlarını yazar (önizleme
 * canlı veritabanına bağlıdır, yazmaz: aynı sonucu bellekte hesaplar).
 */
async function kademeKur(
  kisiler: { uid: string; gizli: boolean; istat: Parameters<typeof haftaXp>[0] }[],
  kayitlar: Map<string, KademeKaydi>,
  hafta: number,
): Promise<KademeDurumu> {
  const [gecenDuzen, buDuzen] = await Promise.all([duzenOku(hafta - 7), duzenOku(hafta)]);
  const durum = kademeDurumu(
    kisiler
      .filter((k) => !k.gizli)
      .map((k) => ({
        uid: k.uid,
        kayit: kayitlar.get(k.uid),
        xpGecen: haftaXp(k.istat, hafta - 7),
        xpBu: haftaXp(k.istat, hafta),
      })),
    hafta,
    gecenDuzen,
    buDuzen,
  );
  const db = adminDb();
  if (db && gonderimOrtamiUygunMu(process.env.VERCEL_ENV)) {
    // Önce kişi kayıtları (toplu yazma en fazla 500 işlem), en son düzen: düzen yazıldıysa geçiş tamamdır.
    for (let i = 0; i < durum.yazilacak.length; i += 400) {
      const yaz = db.batch();
      for (const y of durum.yazilacak.slice(i, i + 400)) yaz.set(db.doc(`users/${y.uid}/lig/kademe`), y.kayit);
      await yaz.commit();
    }
    if (!buDuzen) await db.collection("ligKademe").doc(String(hafta)).set(durum.duzen);
  }
  return durum;
}

async function topla(): Promise<Lig> {
  const [anlik, belgeler] = await Promise.all([
    kullaniciVerisi(),
    ligBelgeleri().catch((): LigBelgeleri => ({ ayar: new Map(), kademe: new Map() })),
  ]);
  const ayar = belgeler.ayar;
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
  const veri = siralamaKur(girdiler, haftaBasi(bugun), anlik.zaman);
  let kademe: Lig["kademe"];
  if (ozellikAcik("kademeliLig")) {
    try {
      const durum = await kademeKur(bulut, belgeler.kademe, haftaBasi(bugun));
      const satir = new Map(
        girdiler.map((g) => [
          g.uid,
          { uid: g.uid, ad: gorunenAd(g.ad, g.uid), avatar: g.ayar.a ?? VARSAYILAN_AVATAR, deger: g.deger.hafta },
        ]),
      );
      kademe = { durum, satir };
    } catch (e) {
      console.error("kademeli lig", (e as Error).message);
    }
  }
  const gecen = gecmis[0];
  const kimlik = new Map(girdiler.map((g) => [g.uid, g]));
  const gecenHafta = gecen
    ? {
        oyuncu: gecen.degerler.length,
        kazananlar: haftaKazananlari(gecen).flatMap(({ uid, xp }) => {
          const g = kimlik.get(uid);
          return g ? [{ uid, ad: gorunenAd(g.ad, uid), avatar: g.ayar.a ?? VARSAYILAN_AVATAR, deger: xp }] : [];
        }),
      }
    : null;
  return { veri, kisi, gecmis, gecenHafta, kademe };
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

/** Kullanıcının bu haftaki kademe grubu (girişli, gizli değil, bayrak açık). */
function kademeBilgisi(l: Lig, uid: string): KademeBilgisi | null {
  if (!l.kademe || !l.kisi.has(uid)) return null;
  const { durum, satir } = l.kademe;
  const g = durum.grup(uid);
  const uyeler = [...satir.values()]
    .filter((s) => s.deger > 0 && l.kisi.has(s.uid) && durum.grup(s.uid) === g)
    .sort((a, b) => b.deger - a.deger || a.ad.localeCompare(b.ad, "tr") || a.uid.localeCompare(b.uid));
  const grup: LigTablosu = { ilk: uyeler, degerler: uyeler.map((s) => s.deger) };
  const benVar = uyeler.some((s) => s.uid === uid);
  return {
    kademe: durum.kademe(uid),
    grup,
    yukselen: durum.duzen.tek ? 0 : yukselenSayisi(uyeler.length + (benVar ? 0 : 1)),
    degisim: degisimYonu(durum.oncekiKademe(uid), durum.kademe(uid)),
  };
}

/** Lig tabloları ve (varsa) kullanıcının sunucudaki değerleri. Servis hesabı yoksa hata fırlatır. */
export async function ligVerisi(uid: string | null) {
  const l = await lig();
  return {
    veri: l.veri,
    benimSunucuDegerim: uid ? (l.kisi.get(uid) ?? null) : null,
    kademe: uid ? kademeBilgisi(l, uid) : null,
    gecenHafta: l.gecenHafta,
  };
}

/** Pazartesi sabah cron'u: haftanın kademe geçişini (ve düzenini) yazar. Kimse ligi açmasa da geçiş kaçmaz. */
export async function kademeGecisiniYap(): Promise<boolean> {
  const l = await lig();
  return !!l.kademe;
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
