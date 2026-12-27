/**
 * Kademeli lig (bayrak `kademeliLig`). Saf ve testlidir; sunucu (`sunucu.ts`) çağırır.
 *
 * - Beş kademe: Papatya → Lale → Gül → Orkide → Lotus. Yeni gelen Papatya'dan başlar.
 * - "Bu hafta" sıralaması herkes yerine kullanıcının grubunu gösterir (10–15 kişi). Seri ve Çiçek
 *   sıralamaları herkese açık kalır.
 * - Grup sayısı ve kademe birleştirme GEÇEN haftanın aktif sayılarına göre hafta başında sabittir;
 *   kişi grubuna `uid + hafta` karmasıyla düşer. Böylece hafta içinde yeni gelen biri başkalarını
 *   grup değiştirtmez.
 * - Haftanın sonunda grubun ilki/ilk 3'ü bir üst kademeye çıkar, sonuncusu/son 3'ü iner
 *   (`yukselenSayisi`). O hafta XP kazanmayan gruba girmez, kademesi değişmez.
 * - Geçen hafta toplam aktif kişi `TEK_LIG_ESIGI`'nin altındaysa herkes tek grupta, yükselme ve
 *   düşme yok: ekran bugünkü genel lig gibidir, başlıkta yalnız lig adı görünür.
 *
 * Kalıcı veri (yalnız sunucu, firebase-admin yazar; istemci okumaz, Firestore kuralı değişmedi):
 * - `users/{uid}/lig/kademe` = { k: kademe, o: önceki kademe, h: geçişin yapıldığı hafta başı (gün no) }.
 * - `ligKademe/{hafta başı}` = o haftanın grup düzeni (`GrupDuzeni`); geçiş biten haftanın düzeniyle
 *   hesaplanır, düzen yoksa (özelliğin ilk haftası) geçiş yapılmaz.
 */

import type { LigTablosu } from "./lig";

export const KADEMELER = ["papatya", "lale", "gul", "orkide", "lotus"] as const;
export type Kademe = (typeof KADEMELER)[number];

export const KADEME_ADI: Record<Kademe, string> = {
  papatya: "Papatya Ligi",
  lale: "Lale Ligi",
  gul: "Gül Ligi",
  orkide: "Orkide Ligi",
  lotus: "Lotus Ligi",
};

/** Bu sayının altında (geçen haftanın aktif kişisi) tek lig, yükselme/düşme yok. */
export const TEK_LIG_ESIGI = 20;
/** Bir grubun hedef büyüklüğü (10–15 arası kalsın diye). */
export const GRUP_HEDEF = 12;
/** Bu sayıdan az aktif kişisi kalan kademe komşusuyla birleşir. */
export const KADEME_EN_AZ = 6;

/** Kayıtlı kademe belgesi (`users/{uid}/lig/kademe`). */
export type KademeKaydi = { k: Kademe; o?: Kademe; h: number };

const kademeMi = (v: unknown): v is Kademe => typeof v === "string" && (KADEMELER as readonly string[]).includes(v);

export function kademeKaydiCoz(ham: unknown): KademeKaydi | undefined {
  if (!ham || typeof ham !== "object") return undefined;
  const h = ham as Record<string, unknown>;
  if (!kademeMi(h.k) || typeof h.h !== "number") return undefined;
  return { k: h.k, h: h.h, ...(kademeMi(h.o) ? { o: h.o } : {}) };
}

/**
 * Kullanıcının `hafta` başlayan haftadaki kademesi. Geçiş kaydı yazılmadıysa (önizleme ya da henüz
 * çalışmadı) `gecis` (bu haftaya geçişte değişenler) ile hesaplanır.
 */
export function buHaftakiKademe(
  kayit: KademeKaydi | undefined,
  hafta: number,
  gecis: Map<string, Kademe>,
  uid: string,
) {
  if (kayit?.h === hafta) return kayit.k;
  return gecis.get(uid) ?? kayit?.k ?? "papatya";
}

/** Kullanıcının `hafta` başlayan haftadan önceki haftadaki kademesi. */
export function oncekiKademe(kayit: KademeKaydi | undefined, hafta: number): Kademe {
  if (!kayit) return "papatya";
  return kayit.h === hafta ? (kayit.o ?? kayit.k) : kayit.k;
}

/** Basit, sabit karma (FNV-1a, 32 bit). */
function karma(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Hafta için grup düzeni. `gecenAktif`: geçen hafta XP kazanan kişilerin o haftaki kademeleri.
 * Dönen `kume` her kademeyi birleştiği kademe kümesine (en düşük kademe adıyla), `grupSayisi` her
 * kümenin grup sayısına eşler. `tek` ise herkes tek grupta.
 */
export type GrupDuzeni = { tek: boolean; kume: Record<Kademe, Kademe>; grupSayisi: Partial<Record<Kademe, number>> };

export function grupDuzeni(gecenAktif: Kademe[]): GrupDuzeni {
  const kume = Object.fromEntries(KADEMELER.map((k) => [k, k])) as Record<Kademe, Kademe>;
  if (gecenAktif.length < TEK_LIG_ESIGI) {
    for (const k of KADEMELER) kume[k] = "papatya";
    return { tek: true, kume, grupSayisi: { papatya: 1 } };
  }
  const sayi = new Map<Kademe, number>(KADEMELER.map((k) => [k, 0]));
  for (const k of gecenAktif) sayi.set(k, sayi.get(k)! + 1);
  // Aşağıdan yukarı: az kişili kademe bir üsttekiyle birleşir; en üstte kalan az kişiyse aşağı katılır.
  const kumeler: { kademeler: Kademe[]; sayi: number }[] = [];
  let acik: { kademeler: Kademe[]; sayi: number } | null = null;
  for (const k of KADEMELER) {
    acik ??= { kademeler: [], sayi: 0 };
    acik.kademeler.push(k);
    acik.sayi += sayi.get(k)!;
    if (acik.sayi >= KADEME_EN_AZ) {
      kumeler.push(acik);
      acik = null;
    }
  }
  if (acik) {
    const son = kumeler[kumeler.length - 1];
    if (son) {
      son.kademeler.push(...acik.kademeler);
      son.sayi += acik.sayi;
    } else kumeler.push(acik);
  }
  const grupSayisi: Partial<Record<Kademe, number>> = {};
  for (const c of kumeler) {
    const ad = c.kademeler[0]!;
    for (const k of c.kademeler) kume[k] = ad;
    grupSayisi[ad] = Math.max(1, Math.round(c.sayi / GRUP_HEDEF));
  }
  return { tek: false, kume, grupSayisi };
}

/** Kişinin grubu: "papatya#0" gibi. Tek ligde herkes "tek". */
export function grupAnahtari(d: GrupDuzeni, kademe: Kademe, uid: string, hafta: number): string {
  if (d.tek) return "tek";
  const kume = d.kume[kademe];
  const n = d.grupSayisi[kume] ?? 1;
  return `${kume}#${karma(`${uid}|${hafta}`) % n}`;
}

/** Grupta yükselen ve düşen sayısı (ikisi çakışmasın: en fazla 3, grubun yarısından az). */
export const yukselenSayisi = (grupBuyuklugu: number) => Math.min(3, Math.floor((grupBuyuklugu - 1) / 2));

export type Oyuncu = { uid: string; kademe: Kademe; deger: number };

/** Grup içi sıra: değer büyükten küçüğe, eşitlikte uid (sunucu ve geçiş aynı kuralı kullanır). */
const sirala = (a: Oyuncu, b: Oyuncu) => b.deger - a.deger || a.uid.localeCompare(b.uid);

/**
 * Biten haftanın geçişi. `oyuncular`: o hafta XP kazananlar, o haftaki kademeleriyle. `duzen`: o
 * haftanın grup düzeni. Dönen harita yalnız kademesi değişenleri içerir.
 */
export function haftaGecisi(oyuncular: Oyuncu[], duzen: GrupDuzeni, hafta: number): Map<string, Kademe> {
  const degisen = new Map<string, Kademe>();
  if (duzen.tek) return degisen;
  const gruplar = new Map<string, Oyuncu[]>();
  for (const o of oyuncular) {
    if (o.deger <= 0) continue;
    const g = grupAnahtari(duzen, o.kademe, o.uid, hafta);
    gruplar.set(g, [...(gruplar.get(g) ?? []), o]);
  }
  for (const uyeler of gruplar.values()) {
    uyeler.sort(sirala);
    const n = yukselenSayisi(uyeler.length);
    uyeler.forEach((o, i) => {
      const s = KADEMELER.indexOf(o.kademe);
      if (i < n && s < KADEMELER.length - 1) degisen.set(o.uid, KADEMELER[s + 1]!);
      else if (i >= uyeler.length - n && s > 0) degisen.set(o.uid, KADEMELER[s - 1]!);
    });
  }
  return degisen;
}

/** İstemciye giden kademe bilgisi (yalnız girişli kullanıcıya, kendi grubu için). */
export type KademeBilgisi = {
  kademe: Kademe;
  /** Grubun "Bu hafta" tablosu: `ilk` grubun herkesi (yalnız ad ve avatar), `degerler` sıra hesabı için. */
  grup: LigTablosu;
  /** Bu hafta grupta ilk kaç kişi çıkar / son kaç kişi iner (tek ligde 0). */
  yukselen: number;
  /** Bu hafta başındaki geçişte kademe değiştiyse. */
  degisim: "yukseldi" | "dustu" | null;
};

/** Kayıttaki geçişe göre kademe değişimi (kayıt yazılmadıysa `oncekiKademe` ile hesaplanır). */
export function degisimYonu(onceki: Kademe, simdiki: Kademe): KademeBilgisi["degisim"] {
  const a = KADEMELER.indexOf(onceki);
  const b = KADEMELER.indexOf(simdiki);
  return b > a ? "yukseldi" : b < a ? "dustu" : null;
}

export function grupDuzeniCoz(ham: unknown): GrupDuzeni | undefined {
  if (!ham || typeof ham !== "object") return undefined;
  const h = ham as Record<string, unknown>;
  if (typeof h.tek !== "boolean" || !h.kume || typeof h.kume !== "object") return undefined;
  const kume = {} as Record<Kademe, Kademe>;
  for (const k of KADEMELER) {
    const v = (h.kume as Record<string, unknown>)[k];
    if (!kademeMi(v)) return undefined;
    kume[k] = v;
  }
  const grupSayisi: Partial<Record<Kademe, number>> = {};
  for (const [k, v] of Object.entries((h.grupSayisi as Record<string, unknown>) ?? {})) {
    if (kademeMi(k) && typeof v === "number" && v >= 1) grupSayisi[k] = Math.floor(v);
  }
  return { tek: h.tek, kume, grupSayisi };
}

/** Kademe hesabının girdisi: sıralamada görünen (gizli olmayan) bulut kullanıcıları. */
export type KademeKisisi = { uid: string; kayit?: KademeKaydi; xpGecen: number; xpBu: number };

export type KademeDurumu = {
  /** Bu haftanın grup düzeni (kayıtlı değilse geçen haftanın aktiflerinden kurulur). */
  duzen: GrupDuzeni;
  /** Bu haftaya geçişte kademesi değişenler. */
  gecis: Map<string, Kademe>;
  /** Yazılması gereken kademe kayıtları (geçen hafta aktif olup bu hafta için kaydı olmayanlar). */
  yazilacak: { uid: string; kayit: KademeKaydi }[];
  kademe: (uid: string) => Kademe;
  oncekiKademe: (uid: string) => Kademe;
  grup: (uid: string) => string;
};

/**
 * Bu haftanın kademe durumu. `gecenDuzen`: geçen haftanın kayıtlı düzeni (yoksa geçiş yapılmaz),
 * `buDuzen`: bu haftanın kayıtlı düzeni (yoksa kurulur ve yazılır).
 */
export function kademeDurumu(
  kisiler: KademeKisisi[],
  hafta: number,
  gecenDuzen: GrupDuzeni | undefined,
  buDuzen: GrupDuzeni | undefined,
): KademeDurumu {
  const kayit = new Map(kisiler.map((k) => [k.uid, k.kayit]));
  const once = (uid: string) => oncekiKademe(kayit.get(uid), hafta);
  const gecenOyuncular = kisiler
    .filter((k) => k.xpGecen > 0)
    .map((k) => ({ uid: k.uid, kademe: once(k.uid), deger: k.xpGecen }));
  const gecis = gecenDuzen ? haftaGecisi(gecenOyuncular, gecenDuzen, hafta - 7) : new Map<string, Kademe>();
  const duzen = buDuzen ?? grupDuzeni(gecenOyuncular.map((o) => o.kademe));
  const kademe = (uid: string) => buHaftakiKademe(kayit.get(uid), hafta, gecis, uid);
  const yazilacak = gecenDuzen
    ? gecenOyuncular
        .filter((o) => kayit.get(o.uid)?.h !== hafta && (gecis.has(o.uid) || kayit.get(o.uid)))
        .map((o) => ({ uid: o.uid, kayit: { k: kademe(o.uid), o: o.kademe, h: hafta } }))
    : [];
  return {
    duzen,
    gecis,
    yazilacak,
    kademe,
    oncekiKademe: once,
    grup: (uid) => grupAnahtari(duzen, kademe(uid), uid, hafta),
  };
}
