/**
 * Rozet kaydı ve rozet verisinin (checkBadges girdisi) sitenin kaydından kurulması.
 *
 * Kayıt (`Kayit.rozet`; girişliyse `users/{uid}/rozet/kayit` belgesi, misafirde localStorage):
 * - k: kazanılan rozetler, kayıt anahtarı (kayitAnahtari: badgeKey, dile bağlı rozette "en:" önekli)
 *   → kazanma tarihi (YYYY-AA-GG)
 * - y: gün numarası → o gün sulanan yaprak sayısı (son YAPRAK_GUN_SINIRI gün). Günlük hedef serisi,
 *   ayın çiçekleri ve aktif günler buradan hesaplanır (done yalnız son sulama gününü tutar).
 * - s: son etkin gün numarası ("Yeniden Filizlen": ara kaç gün sürdü)
 * - w: haftalık (pazartesi) denetimin son yapıldığı ISO hafta
 * - z: Bahçe sözü { n: 7|14|30 gün, b: başlangıç günü } (bkz. lib/ogrenme/bahceSozu.ts)
 * - g: günlük görevlerde "alındı" işareti { d: gün, a: bit maskesi } (bkz. lib/ogrenme/gorevler.ts)
 * - a: anı mührü, anahtar → "tarih|dil|cümle", en fazla 100 (bkz. ./ani.ts)
 * - h: harcanan güneş { s: toplam, c: son canlandırma günü } (bkz. lib/ogrenme/canlandirma.ts)
 */
import { tx } from "@/lib/arayuz/dil";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import type { PuanSecenegi } from "@/lib/ogrenme/cicekPuani";
import { anilarBirlestir, anilarCoz, type Anilar } from "./ani";
import { harcamaBirlestir, harcamaCoz, type Harcama } from "@/lib/ogrenme/canlandirma";
import { sozCoz, tutulanSoz, type BahceSozu } from "@/lib/ogrenme/bahceSozu";
import { gorevKaydiBirlestir, gorevKaydiCoz, type GorevKaydi } from "@/lib/ogrenme/gorevler";
import { GUNLUK_HEDEF_YAPRAK, CICEK_YAPRAK, gunNo, gununYapraklari } from "@/lib/ogrenme/gunluk";
import { cicekActiMi, gunDizesi, suregelenSeri, type Ilerleme } from "@/lib/ogrenme/ilerleme";
import type { HaftaSirasi } from "@/lib/lig/lig";
import type { Istat } from "@/lib/uygulama/istat";
import { isoHafta, kayitAnahtari, rozetBul, rozetleriDenetle, type RozetVerisi } from "./rozet";

export type RozetKaydi = {
  k: Record<string, string>;
  y?: Record<string, number>;
  s?: number;
  w?: string;
  z?: BahceSozu;
  g?: GorevKaydi;
  a?: Anilar;
  h?: Harcama;
};

export const YAPRAK_GUN_SINIRI = 62;
export const AZAMI_ROZET = 2000;
const SEVIYE_ADLARI = ["tohum", "filiz", "cicek", "agac", "orman"] as const;

const tarih = (gun: number) => new Date(gun * 864e5).toISOString().slice(0, 10);

/** Ham veriyi güvenli biçime çevirir; bozuk alanlar düşer. */
export function rozetKaydiCoz(ham: unknown): RozetKaydi {
  const o: RozetKaydi = { k: {} };
  if (!ham || typeof ham !== "object") return o;
  const h = ham as Record<string, unknown>;
  if (h.k && typeof h.k === "object")
    for (const [a, t] of Object.entries(h.k as Record<string, unknown>))
      if (a.length <= 60 && typeof t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t)) o.k[a] = t;
  if (h.y && typeof h.y === "object") {
    const y: Record<string, number> = {};
    for (const [g, n] of Object.entries(h.y as Record<string, unknown>))
      if (/^\d{5}$/.test(g) && typeof n === "number" && n > 0) y[g] = Math.round(n);
    o.y = yapraklariKirp(y);
  }
  if (typeof h.s === "number" && Number.isInteger(h.s)) o.s = h.s;
  if (typeof h.w === "string" && /^\d{4}-W\d{2}$/.test(h.w)) o.w = h.w;
  const z = sozCoz(h.z);
  if (z) o.z = z;
  const g = gorevKaydiCoz(h.g);
  if (g) o.g = g;
  const a = anilarCoz(h.a);
  if (a) o.a = a;
  const hc = harcamaCoz(h.h);
  if (hc) o.h = hc;
  return o;
}

function yapraklariKirp(y: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(y)
      .sort(([a], [b]) => Number(b) - Number(a))
      .slice(0, YAPRAK_GUN_SINIRI),
  );
}

/** İki cihazın kaydı: rozetler birleşir (erken tarih kalır), günlük yapraklar büyük olan. */
export function rozetKaydiBirlestir(a: RozetKaydi | undefined, b: RozetKaydi | undefined): RozetKaydi | undefined {
  if (!a) return b;
  if (!b) return a;
  const k = { ...a.k };
  for (const [x, t] of Object.entries(b.k)) if (!k[x] || t < k[x]!) k[x] = t;
  const y = { ...a.y };
  for (const [g, n] of Object.entries(b.y ?? {})) y[g] = Math.max(y[g] ?? 0, n);
  const o: RozetKaydi = { k, y: yapraklariKirp(y) };
  const s = Math.max(a.s ?? 0, b.s ?? 0);
  if (s) o.s = s;
  const w = [a.w, b.w].filter(Boolean).sort().at(-1);
  if (w) o.w = w;
  // Söz: daha yeni başlayan kalır.
  const z = [a.z, b.z]
    .filter((x): x is BahceSozu => !!x)
    .sort((x, y) => x.b - y.b)
    .at(-1);
  if (z) o.z = z;
  const g = gorevKaydiBirlestir(a.g, b.g);
  if (g) o.g = g;
  const an = anilarBirlestir(a.a, b.a);
  if (an) o.a = an;
  const hb = harcamaBirlestir(a.h, b.h);
  if (hb) o.h = hb;
  return o;
}

/** Rozet verisinin dayandığı kayıt alanları. */
export type RozetGirdisi = Ilerleme & {
  /** Etkin dil (dile bağlı rozetlerin anahtarı için); yoksa "en". */
  lang?: string;
  kelime?: Record<string, unknown>;
  istat?: Istat;
  rozet?: RozetKaydi;
};

/** Etkin dilde açılan çiçekler (`cicekDurumu().acti`: her beceride 4 doğru ya da ≥ 280 puan) toplamı ve seviye seviye. */
export function acilanCicekler(g: Ilerleme, paket: PaketIskeleti, secenek?: PuanSecenegi) {
  const seviyeler: Partial<Record<(typeof SEVIYE_ADLARI)[number], number>> = {};
  let toplam = 0;
  paket.seviyeler.forEach((s, sv) => {
    const n = s.kaliplar.filter((k) => cicekActiMi(g, sv, k, secenek)).length;
    if (SEVIYE_ADLARI[sv]) seviyeler[SEVIYE_ADLARI[sv]] = n;
    toplam += n;
  });
  return { toplam, seviyeler };
}

/** Etkin günler (yaprak sulanan ya da istatistikte cevap olan), YYYY-AA-GG. */
function etkinGunler(g: RozetGirdisi): number[] {
  const gunler = new Set<number>();
  for (const [d, n] of Object.entries(g.rozet?.y ?? {})) if (n > 0) gunler.add(Number(d));
  for (const [d, v] of Object.entries(g.istat ?? {})) if (v.x || Object.keys(v.b ?? {}).length) gunler.add(Number(d));
  return [...gunler].sort((a, b) => a - b);
}

/**
 * checkBadges girdisi. `simdi` kullanıcının yerel saati. Haftalık lig sıraları (weekRank*) yalnız
 * pazartesi denetiminde, sunucunun geriye dönük hesabından gelir (`haftalikRozetler`).
 */
export function rozetVerisi(
  g: RozetGirdisi,
  paket: PaketIskeleti,
  simdi: Date,
  secenek?: PuanSecenegi,
  ekler: Partial<RozetVerisi> = {},
): RozetVerisi {
  const bugun = gunNo(simdi);
  const today = gunDizesi(simdi);
  const streakDays = suregelenSeri(g.streak, today);
  const { toplam, seviyeler } = acilanCicekler(g, paket, secenek);
  const y = g.rozet?.y ?? {};
  let goalStreakDays = 0;
  for (let d = bugun; (y[String(d)] ?? 0) >= GUNLUK_HEDEF_YAPRAK; d--) goalStreakDays++;
  const ay = today.slice(0, 7);
  const etkin = etkinGunler(g).map(tarih);
  const ayGunleri = Object.entries(y).filter(([d]) => tarih(Number(d)).startsWith(ay));
  const monthXp = Object.entries(g.istat ?? {})
    .filter(([d]) => tarih(Number(d)).startsWith(ay))
    .reduce((t, [, v]) => t + (v.x ?? 0), 0);
  return {
    today,
    totalXp: g.xp,
    streakDays,
    flowersBloomed: toplam,
    levelFlowers: seviyeler,
    todayFlowers: Math.floor(gununYapraklari(g, bugun) / CICEK_YAPRAK),
    goalStreakDays,
    vocabCount: Object.keys(g.kelime ?? {}).length,
    lessonsCompleted: Object.keys(g.done).length,
    monthActiveDays: etkin.filter((d) => d.startsWith(ay)).length,
    monthXp,
    monthFlowers: Math.floor(ayGunleri.reduce((t, [, n]) => t + n, 0) / CICEK_YAPRAK),
    activeDates: etkin,
    pledgeKept: tutulanSoz(g.rozet?.z, g, bugun),
    ...ekler,
  };
}

export type RozetSonucu = { kayit: RozetKaydi; yeniler: string[] };

/**
 * Ders sonu: bugünün yaprak sayısını kaydeder, "ara" süresini hesaplar, şartı sağlanan ve henüz
 * kaydedilmemiş rozetleri tarihle ekler. `yeniler` rozet kimlikleri (kademe @n ile), kutlama sırasıyla.
 */
export function dersSonuRozetleri(g: RozetGirdisi, paket: PaketIskeleti, simdi: Date, secenek?: PuanSecenegi) {
  const bugun = gunNo(simdi);
  const eski = g.rozet ?? { k: {} };
  const y = yapraklariKirp({ ...eski.y, [String(bugun)]: Math.max(eski.y?.[bugun] ?? 0, gununYapraklari(g, bugun)) });
  const ara = eski.s && eski.s < bugun ? bugun - eski.s : undefined;
  const kayit: RozetKaydi = { ...eski, y, s: bugun };
  const v = rozetVerisi({ ...g, rozet: kayit }, paket, simdi, secenek, ara ? { returnGapDays: ara } : {});
  return kaydet(kayit, rozetleriDenetle(v, "ders_sonu"), simdi, g.lang || "en");
}

/**
 * Geçen haftanın lig değerleri: final sıra, oyuncu sayısı ve önceki haftaya göre yükseliş.
 * `lig` sunucunun geriye dönük hesabıdır (yeniden eskiye, `bas` = pazartesi gün numarası).
 */
export function gecenHaftaLigi(lig: HaftaSirasi[] | undefined, gecenPzt: number): Partial<RozetVerisi> {
  const gecen = lig?.find((h) => h.bas === gecenPzt);
  if (!gecen) return {};
  const onceki = lig?.find((h) => h.bas === gecenPzt - 7);
  const o: Partial<RozetVerisi> = { weekPlayers: gecen.oyuncu };
  if (gecen.sira) o.weekRankFinal = gecen.sira;
  if (gecen.sira && onceki?.sira) o.weekRankGain = onceki.sira - gecen.sira;
  return o;
}

/**
 * Pazartesi denetimi (haftada bir, haftanın ilk açılışında): geçen haftanın etkin gün sayısıyla
 * "Tam Hafta", lig sırasıyla Zirve, Podyum ve Yükselen Filiz. `lig`: girişliyse sunucudan gelen
 * geçmiş sıralar (misafirde boş); `null` sunucu hatasıdır: hafta işaretlenmez, sonraki açılışta
 * yeniden denenir.
 */
export function haftalikRozetler(g: RozetGirdisi, simdi: Date, lig?: HaftaSirasi[] | null): RozetSonucu {
  const eski = g.rozet ?? { k: {} };
  const hafta = isoHafta(simdi);
  if (eski.w === hafta || lig === null) return { kayit: eski, yeniler: [] };
  const gecenPzt = gecenPazartesi(simdi);
  const etkin = new Set(etkinGunler(g));
  let weekActiveDays = 0;
  for (let d = gecenPzt; d < gecenPzt + 7; d++) if (etkin.has(d)) weekActiveDays++;
  const kayit: RozetKaydi = { ...eski, w: hafta };
  // Geçen haftanın anahtarıyla kaydedilir (rozet o haftaya aittir).
  const gecen = new Date(simdi.getTime() - 7 * 864e5);
  const v: RozetVerisi = { today: gunDizesi(simdi), weekActiveDays, ...gecenHaftaLigi(lig, gecenPzt) };
  const ids = eski.w ? rozetleriDenetle(v, "pazartesi") : [];
  return kaydet(kayit, ids, simdi, g.lang || "en", gecen);
}

/** Geçen haftanın pazartesisinin gün numarası (yerel saat). */
export function gecenPazartesi(simdi: Date): number {
  return gunNo(simdi) - ((simdi.getDay() + 6) % 7) - 7;
}

function kaydet(kayit: RozetKaydi, ids: string[], simdi: Date, dil: string, anahtarTarihi = simdi): RozetSonucu {
  const k = { ...kayit.k };
  const yeniler: string[] = [];
  const t = gunDizesi(simdi);
  for (const id of ids) {
    const a = kayitAnahtari(id, anahtarTarihi, dil);
    if (k[a] || Object.keys(k).length >= AZAMI_ROZET) continue;
    k[a] = t;
    yeniler.push(id);
  }
  return { kayit: { ...kayit, k }, yeniler };
}

/** Kutlama başlığı: kademede o kademenin adı (Ekildi, Büyüyor, Hasat, sonuncuda rozetin adı). */
export function kutlamaBasligi(id: string): string {
  const b = rozetBul(id);
  if (!b) return id;
  const n = Number(id.split("@")[1]);
  return tx(b.stages && n ? (b.stages[n - 1]?.title ?? b.name) : b.name);
}
