import "server-only";
import { cevir } from "@/lib/arayuz/dil";
import { yenilikListesi } from "@/lib/yenilik/yenilikler";
import { FieldValue, type DocumentReference } from "firebase-admin/firestore";
import type { Message } from "firebase-admin/messaging";
import { adminDb, adminMessaging } from "@/lib/firebase/admin";
import { pushGidebilirMi } from "@/lib/admin/geriCagirma";
import { gunNoTz, gunTarihi } from "@/lib/admin/zaman";
import { kullaniciVerisi } from "@/lib/admin/sunucu/veri";
import { haftaSirasi } from "@/lib/lig/lig";
import { susayanSayisi } from "@/lib/ogrenme/solma";
import { gecmisTablolar } from "@/lib/lig/sunucu";
import {
  aksamGonderimleri,
  duyuruGonderimleri,
  belirtecler,
  BILDIRIM_BAGLANTISI,
  haftalikAday,
  pazartesiMi,
  GECERSIZ_BELIRTEC_HATALARI,
  sabahGonderimleri,
  type Abone,
  type BildirimDurumu,
  type BildirimKaydi,
  type Gonderim,
  type Mesaj,
} from "./bildirim";

/**
 * Bildirim gönderimi (firebase-admin + FCM). Vercel Cron uç noktaları (`/api/bildirim/aksam`,
 * `/api/bildirim/sabah`) çağırır; aboneler `users/{uid}/bildirim/ayar` belgelerinden bulunur.
 * Gönderilen gün `users/{uid}/bildirim/durum`'a yazılır: cron iki kez tetiklense de günde bir mesaj.
 * Pazartesi sabahı abonelerin geçen haftası (lig sırası, etkin günler) da hesaplanır: kazanılan ama
 * uygulamada henüz alınmamış haftalık rozetler bildirilir (rozetin kaydı yine uygulamada yapılır).
 */

export type Tur = "aksam" | "sabah";
export type Sonuc = { bugun: string; aday: number; gonderilen: number; basarisiz: number; silinen: number };

/** Türkiye saatine göre bugün ("YYYY-AA-GG"). */
export const bugunTr = (ms = Date.now()) => gunTarihi(gunNoTz(ms));

/** Saat (sn): hatırlatma gün bitince, özel gün bildirimi akşama kadar anlamını yitirir. */
const OMUR: Record<Tur | "duyuru" | "geri", number> = {
  aksam: 5 * 3600,
  sabah: 10 * 3600,
  duyuru: 3 * 86400,
  geri: 12 * 3600,
};

async function aboneler(ms = Date.now()): Promise<Abone[]> {
  const bugunNo = gunNoTz(ms);
  const db = adminDb();
  if (!db) throw new Error("servis-hesabi-yok");
  const s = await db.collectionGroup("bildirim").get();
  const m = new Map<string, { ayar?: unknown; durum?: BildirimDurumu; ref: DocumentReference }>();
  for (const d of s.docs) {
    const sahip = d.ref.parent.parent;
    if (!sahip || sahip.parent.id !== "users") continue;
    const g = m.get(sahip.id) ?? { ref: sahip };
    if (d.id === "ayar") g.ayar = d.data();
    else if (d.id === "durum") g.durum = d.data() as BildirimDurumu;
    m.set(sahip.id, g);
  }
  const liste = [...m.entries()]
    .map(([uid, g]) => ({ uid, ref: g.ref, durum: g.durum ?? {}, belirtecler: belirtecler(g.ayar) }))
    .filter((a) => a.belirtecler.length);
  // Seri (streak) ana belgede; yalnız abonelerinki okunur.
  const sonuc: Abone[] = [];
  for (let i = 0; i < liste.length; i += 100) {
    const parca = liste.slice(i, i + 100);
    const belgeler = await db.getAll(...parca.map((a) => a.ref));
    belgeler.forEach((b, j) => {
      const a = parca[j]!;
      const streak = b.get("streak") as Abone["streak"] | undefined;
      // Susayan çiçekler (aralıklı tekrar) etkin dilin `done` tarihlerinden; belge zaten okunuyor.
      const susayan = susayanSayisi(b.get("done") as Record<string, unknown> | undefined, bugunNo);
      const dil = b.get("native") === "en" ? ("en" as const) : ("tr" as const);
      sonuc.push({ uid: a.uid, belirtecler: a.belirtecler, durum: a.durum, streak, susayan, dil });
    });
  }
  return sonuc;
}

/** Mesajları gönderir; gönderilen günü işaretler, geçersiz belirteçleri siler. */
async function gonder(
  gonderimler: Gonderim[],
  aboneMap: Map<string, Abone>,
  tur: Tur | "duyuru" | "geri",
  isaret: { alan: keyof BildirimDurumu; deger: string },
) {
  const db = adminDb();
  const fcm = adminMessaging();
  if (!db || !fcm) throw new Error("servis-hesabi-yok");
  const isler: { uid: string; cihaz: string; mesaj: Message }[] = [];
  for (const g of gonderimler) {
    for (const b of aboneMap.get(g.uid)?.belirtecler ?? []) {
      isler.push({
        uid: g.uid,
        cihaz: b.cihaz,
        mesaj: {
          token: b.t,
          // Yalnız veri: bildirimi service worker (public/sw.js) kendisi gösterir ve dokununca /app'i açar.
          data: { baslik: g.mesaj.baslik, govde: g.mesaj.govde, link: BILDIRIM_BAGLANTISI, tur },
          webpush: { headers: { TTL: String(OMUR[tur]), Urgency: "normal" } },
        },
      });
    }
  }
  let gonderilen = 0;
  let basarisiz = 0;
  const silinecek = new Map<string, string[]>();
  const ulasan = new Set<string>();
  for (let i = 0; i < isler.length; i += 500) {
    const parca = isler.slice(i, i + 500);
    const cevap = await fcm.sendEach(parca.map((p) => p.mesaj));
    cevap.responses.forEach((r, j) => {
      const is = parca[j]!;
      if (r.success) {
        gonderilen++;
        ulasan.add(is.uid);
        return;
      }
      basarisiz++;
      if (r.error && GECERSIZ_BELIRTEC_HATALARI.has(r.error.code)) {
        silinecek.set(is.uid, [...(silinecek.get(is.uid) ?? []), is.cihaz]);
      } else {
        console.error("bildirim", tur, r.error?.code);
      }
    });
  }
  const yazici = db.bulkWriter();
  for (const uid of ulasan) {
    void yazici.set(db.doc(`users/${uid}/bildirim/durum`), { [isaret.alan]: isaret.deger }, { merge: true });
  }
  for (const [uid, cihazlar] of silinecek) {
    const ref = db.doc(`users/${uid}/bildirim/ayar`);
    void yazici.update(ref, Object.fromEntries(cihazlar.map((c) => [`c.${c}`, FieldValue.delete()])));
  }
  await yazici.close();
  return { gonderilen, basarisiz, silinen: [...silinecek.values()].reduce((t, l) => t + l.length, 0) };
}

/**
 * Pazartesi: her abonenin geçen haftada kazandığı haftalık rozetler. Lig tabloları ve günlük
 * istatistikler ligin önbelleğinden gelir; ek olarak abonelerin rozet kaydı (`w`) okunur.
 */
async function haftalikRozetleriEkle(liste: Abone[], bugun: string) {
  const db = adminDb();
  if (!db || !liste.length) return;
  const [tablolar, anlik] = await Promise.all([gecmisTablolar(), kullaniciVerisi()]);
  const istat = new Map(anlik.kullanicilar.map((o) => [o.uid, o.istat]));
  for (let i = 0; i < liste.length; i += 100) {
    const parca = liste.slice(i, i + 100);
    const kayitlar = await db.getAll(...parca.map((a) => db.doc(`users/${a.uid}/rozet/kayit`)));
    kayitlar.forEach((k, j) => {
      const a = parca[j]!;
      const w = k.get("w");
      a.haftalik = haftalikAday(
        {
          istat: istat.get(a.uid),
          w: typeof w === "string" ? w : undefined,
          lig: tablolar.map((t) => haftaSirasi(t, a.uid)),
        },
        bugun,
      );
    });
  }
}

/** Akşam hatırlatması ya da sabah bildirimi (özel gün; pazartesi ayrıca geçen haftanın rozetleri). */
export async function bildirimleriGonder(tur: Tur, ms = Date.now()): Promise<Sonuc> {
  const bugun = bugunTr(ms);
  const liste = await aboneler(ms);
  if (tur === "sabah" && pazartesiMi(bugun)) {
    // Hesap başarısız olursa özel gün bildirimi yine gider.
    await haftalikRozetleriEkle(
      liste.filter((a) => a.durum.o !== bugun),
      bugun,
    ).catch((e) => console.error("bildirim haftalik", (e as Error).message));
  }
  const gonderimler = tur === "aksam" ? aksamGonderimleri(liste, bugun) : sabahGonderimleri(liste, bugun);
  const aboneMap = new Map(liste.map((a) => [a.uid, a]));
  const s = gonderimler.length
    ? await gonder(gonderimler, aboneMap, tur, { alan: tur === "aksam" ? "h" : "o", deger: bugun })
    : { gonderilen: 0, basarisiz: 0, silinen: 0 };
  return { bugun, aday: gonderimler.length, ...s };
}

/** Profildeki "Deneme bildirimi": yalnız kullanıcının kendi cihazlarına. */
export async function denemeGonder(uid: string): Promise<number> {
  const db = adminDb();
  const fcm = adminMessaging();
  if (!db || !fcm) throw new Error("servis-hesabi-yok");
  const liste = belirtecler((await db.doc(`users/${uid}/bildirim/ayar`).get()).data());
  if (!liste.length) return 0;
  const dil = (await db.doc(`users/${uid}`).get()).get("native") === "en" ? "en" : "tr";
  const cevap = await fcm.sendEach(
    liste.map((b) => ({
      token: b.t,
      data: {
        baslik: cevir("Pollangu bildirimleri açık 🌸", dil),
        govde: cevir("Hatırlatmalar bu cihaza böyle gelecek.", dil),
        link: BILDIRIM_BAGLANTISI,
        tur: "deneme",
      },
      webpush: { headers: { TTL: "600" } },
    })),
  );
  const gecersiz = liste.filter((_, i) => {
    const e = cevap.responses[i]?.error;
    return e && GECERSIZ_BELIRTEC_HATALARI.has(e.code);
  });
  if (gecersiz.length)
    await db
      .doc(`users/${uid}/bildirim/ayar`)
      .update(Object.fromEntries(gecersiz.map((b) => [`c.${b.cihaz}`, FieldValue.delete()])));
  return cevap.successCount;
}

/** Yönetim panelinden "Yenilikler" duyurusu: aboneye duyuru başına bir kez (`durum.d` = duyuru kimliği). */
export async function duyuruGonder(duyuru: { id: string; baslik: string; govde: string; en?: Mesaj }) {
  const liste = await aboneler();
  const gonderimler = duyuruGonderimleri(liste, duyuru);
  const s = gonderimler.length
    ? await gonder(gonderimler, new Map(liste.map((a) => [a.uid, a])), "duyuru", { alan: "d", deger: duyuru.id })
    : { gonderilen: 0, basarisiz: 0, silinen: 0 };
  return { abone: liste.length, aday: gonderimler.length, ...s };
}

/** Bildirim abonesi sayısı ve bu duyuruyu henüz almamış olanlar (gönderimden önce gösterilir). */
export async function duyuruAdaylari(id: string) {
  const liste = await aboneler();
  const en = !!yenilikListesi("en").find((y) => y.id === id);
  return {
    abone: liste.length,
    aday: liste.filter((a) => a.durum.d !== id && (a.dil !== "en" || en)).length,
  };
}

/** Yönetim paneli: kullanıcı başına bildirim aboneliği (cihaz sayısı, ilk/son açılış) ve son gönderimler. */
export async function bildirimKayitlari(): Promise<Map<string, BildirimKaydi>> {
  const db = adminDb();
  if (!db) throw new Error("servis-hesabi-yok");
  const s = await db.collectionGroup("bildirim").get();
  const m = new Map<string, BildirimKaydi>();
  for (const d of s.docs) {
    const sahip = d.ref.parent.parent;
    if (!sahip || sahip.parent.id !== "users") continue;
    const k = m.get(sahip.id) ?? { cihaz: 0, ilk: null, son: null, durum: {} };
    if (d.id === "ayar") {
      const c = (d.get("c") ?? {}) as Record<string, { z?: unknown }>;
      const gecerli = new Set(belirtecler(d.data()).map((b) => b.cihaz));
      const zamanlar = Object.entries(c)
        .filter(([id, v]) => gecerli.has(id) && typeof v?.z === "number")
        .map(([, v]) => v.z as number);
      k.cihaz = gecerli.size;
      k.ilk = zamanlar.length ? Math.min(...zamanlar) : null;
      k.son = zamanlar.length ? Math.max(...zamanlar) : null;
    } else if (d.id === "durum") k.durum = d.data() as BildirimDurumu;
    m.set(sahip.id, k);
  }
  return m;
}

/**
 * Yönetim paneli "Geri çağırma": seçilen kişilerden bildirimi açık, bugün akşam hatırlatması almamış
 * ve 14 gün sınırı dolmuş olanlara bir mesaj; gönderilen gün `durum.g`'ye yazılır (akşam hatırlatması
 * o gün o kişiye gitmez). İngilizce konuşana mesajın hazır İngilizcesi gider.
 */
export async function geriCagirmaGonder(uidler: string[], mesaj: Mesaj, en: Mesaj, ms = Date.now()) {
  const bugun = bugunTr(ms);
  const bugunNo = gunNoTz(ms);
  const istenen = new Set(uidler);
  const liste = (await aboneler(ms)).filter((a) => istenen.has(a.uid) && pushGidebilirMi(a.durum, bugunNo));
  const gonderimler: Gonderim[] = liste.map((a) => ({ uid: a.uid, mesaj: a.dil === "en" ? en : mesaj }));
  const s = gonderimler.length
    ? await gonder(gonderimler, new Map(liste.map((a) => [a.uid, a])), "geri", { alan: "g", deger: bugun })
    : { gonderilen: 0, basarisiz: 0, silinen: 0 };
  return { aday: gonderimler.length, ...s };
}

/** E-posta geri çağırması yönetici tarafından gönderildi: alıcıların `durum.e` günü işaretlenir (14 gün sınırı). */
export async function geriCagirmaEpostaIsaretle(uidler: string[], ms = Date.now()) {
  const db = adminDb();
  if (!db) throw new Error("servis-hesabi-yok");
  const bugun = bugunTr(ms);
  const yazici = db.bulkWriter();
  for (const uid of uidler) void yazici.set(db.doc(`users/${uid}/bildirim/durum`), { e: bugun }, { merge: true });
  await yazici.close();
  return uidler.length;
}
