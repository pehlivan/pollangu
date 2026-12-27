/**
 * Rozetler (tasarım: icerik/kaynak/pollangu-rozetler.js, `npm run rozet:aktar` ile katalog + görseller).
 * Kurallar kitaplıktaki checkBadges / badgeKey / summarize ile birebir aynıdır (test karşılaştırır).
 */
import katalog from "./katalog.json";

export type RozetTuru = "haftalik" | "aylik" | "ozelgun" | "genel";
export type RozetAni = "ders_sonu" | "pazartesi";
export type Kademe = { value: number; tier: string; title: string; tierLabel: string };
export type Kural = {
  metric: string;
  op: "eq" | "gte" | "lte" | "lt";
  value: number;
  key?: string;
  from?: string;
  to?: string;
  minPlayers?: number;
  window?: { from?: string; to?: string; byYear?: Record<string, [string, string]>; config?: "pollanguBirthday" };
};
export type Rozet = {
  id: string;
  name: string;
  type: RozetTuru;
  group: string;
  tier: string;
  tierLabel: string;
  desc: string;
  rule: Kural;
  ruleText: string;
  when: RozetAni;
  notify?: boolean;
  repeatable?: boolean;
  month?: number;
  stages?: Kademe[];
};

export const ROZETLER = katalog.BADGES as Rozet[];
export const AY_TEMALARI = katalog.MONTH_THEMES;

/**
 * Ayarlar. Pollangu doğum günü (AA-GG) boşken o rozet kapalıdır.
 * Bayram tarihleri her yıl katalogdaki rule.window.byYear'a eklenir.
 */
export const ROZET_AYARI: { pollanguBirthday: string | null } = { pollanguBirthday: null };

/** checkBadges'in kullandığı değerler (alan adları kitaplıkla aynı). */
export type RozetVerisi = {
  today: string;
  totalXp?: number;
  streakDays?: number;
  flowersBloomed?: number;
  levelFlowers?: Partial<Record<"tohum" | "filiz" | "cicek" | "agac" | "orman", number>>;
  todayFlowers?: number;
  goalStreakDays?: number;
  vocabCount?: number;
  lessonsCompleted?: number;
  monthActiveDays?: number;
  monthXp?: number;
  monthFlowers?: number;
  activeDates?: string[];
  returnGapDays?: number;
  weekRankFinal?: number;
  weekPlayers?: number;
  weekRankGain?: number;
  weekActiveDays?: number;
  /** Bahçe sözü bütün günleriyle tutulduysa { "<gün sayısı>": 1 } (bkz. lib/ogrenme/bahceSozu.ts). */
  pledgeKept?: Record<string, number>;
};

export const rozetBul = (id: string): Rozet | undefined => ROZETLER.find((b) => b.id === id.split("@")[0]);

const ayGun = (s: string) => s.slice(5, 10);

/** Özel gün penceresi bu günü ("YYYY-AA-GG") kapsıyor mu (bildirimler de kullanır). */
export function pencerede(w: NonNullable<Kural["window"]>, bugun: string): boolean {
  const d = ayGun(bugun);
  let from: string | null | undefined;
  let to: string | null | undefined;
  if (w.byYear) {
    const r = w.byYear[bugun.slice(0, 4)];
    if (!r) return false;
    [from, to] = r;
  } else if (w.config) {
    from = to = ROZET_AYARI[w.config];
    if (!from) return false;
  } else {
    from = w.from;
    to = w.to;
  }
  if (!from || !to) return false;
  return from <= to ? d >= from && d <= to : d >= from || d <= to;
}

/** Kuralın ölçtüğü güncel değer (ilerleme çubuğu için de kullanılır). */
export function deger(r: Kural, v: RozetVerisi): number | undefined {
  if (r.metric === "activeDaysBetween") {
    const y = v.today.slice(0, 4);
    const lo = `${y}-${r.from}`;
    const hi = `${y}-${r.to}`;
    return (v.activeDates ?? []).filter((d) => d >= lo && d <= hi).length;
  }
  // Kurucu Bahçıvan: `to` (YYYY-AA-GG) gününe kadarki etkin günler; tarih geçince ölçülmez (kazanılamaz).
  if (r.metric === "activeDaysUntil") {
    if (!v.today || !r.to || v.today > r.to) return undefined;
    return (v.activeDates ?? []).filter((d) => d <= r.to!).length;
  }
  const x = (v as Record<string, unknown>)[r.metric];
  if (r.key) return (x as Record<string, number> | undefined)?.[r.key];
  return x as number | undefined;
}

function karsilastir(op: Kural["op"], v: number | undefined, x: number): boolean {
  if (v === undefined || v === null) return false;
  switch (op) {
    case "eq":
      return v === x;
    case "gte":
      return v >= x;
    case "lte":
      return v > 0 && v <= x;
    case "lt":
      return v < x;
  }
  return false;
}

/** Şartı sağlanan rozetler: ["ilk-cicek", "seviye-tohum@1", …]. `ne` verilirse yalnız o anın rozetleri. */
export function rozetleriDenetle(v: RozetVerisi, ne?: RozetAni): string[] {
  const out: string[] = [];
  for (const b of ROZETLER) {
    if (ne && b.when !== ne) continue;
    const r = b.rule;
    if (b.month && v.today && Number(v.today.slice(5, 7)) !== b.month) continue;
    if (r.window && !pencerede(r.window, v.today)) continue;
    if (r.minPlayers && (v.weekPlayers ?? 0) < r.minPlayers) continue;
    const x = deger(r, v);
    if (b.stages) b.stages.forEach((s, i) => karsilastir(r.op, x, s.value) && out.push(`${b.id}@${i + 1}`));
    else if (karsilastir(r.op, x, r.value)) out.push(b.id);
  }
  return out;
}

/** ISO hafta: "2026-W51". */
export function isoHafta(d: Date): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const gun = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - gun);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-W${String(Math.ceil(((t.getTime() - y0.getTime()) / 864e5 + 1) / 7)).padStart(2, "0")}`;
}

/** Kayıt anahtarı: genel = id, kademe = id@n, aylık/özel gün = id-YYYY, haftalık = id-YYYY-Www. */
export function rozetAnahtari(id: string, tarih: Date = new Date()): string {
  const b = rozetBul(id);
  if (!b || id.indexOf("@") > 0) return id;
  if (b.type === "aylik" || b.type === "ozelgun") return `${id}-${tarih.getFullYear()}`;
  if (b.type === "haftalik") return `${id}-${isoHafta(tarih)}`;
  return id;
}

/**
 * Dile bağlı rozetler (açılan çiçek ve seviye yolları): sayım etkin dilden yapılır, her dil için ayrı
 * kazanılır; kayıt anahtarının başında dil kodu olur ("en:seviye-tohum@2"). Öbürleri (güneş, seri,
 * özel gün, Kelime Bahçem…) bütün diller için ortaktır.
 */
const DILE_BAGLI_OLCUTLER = new Set(["flowersBloomed", "levelFlowers"]);
export const dileBagliMi = (id: string): boolean => DILE_BAGLI_OLCUTLER.has(rozetBul(id)?.rule.metric ?? "");

/** Sitenin kayıt anahtarı: badgeKey + dile bağlı rozette dil öneki. */
export function kayitAnahtari(id: string, tarih: Date, dil: string): string {
  const a = rozetAnahtari(id, tarih);
  return dileBagliMi(id) ? `${dil}:${a}` : a;
}

/** Kayıt anahtarından rozet kimliği (dil öneki, yıl/hafta eki atılır; kademe @n korunur). */
export function anahtardanKimlik(anahtar: string): string {
  const a = anahtar.replace(/^[a-z]{2,3}:/, "");
  if (a.includes("@")) return a;
  return a.replace(/-\d{4}(-W\d{2})?$/, "");
}

/** Görsel yolu: kademeli rozetin düz kimliği ilk kademeyi gösterir. */
export function rozetGorseli(id: string, kilitli = false): string {
  const b = rozetBul(id);
  const anahtar = b?.stages && !id.includes("@") ? `${id}@1` : id;
  return `/img/rozet/${anahtar.replace("@", "-")}${kilitli ? "-kilitli" : ""}.svg`;
}

/** Özet kartı: verilen tarih aralığında (YYYY-AA-GG, dahil) kazanılan rozetler. */
export function rozetOzeti(kazanilan: { anahtar: string; tarih: string }[], bas: string, son: string) {
  const liste = kazanilan.filter((e) => e.tarih >= bas && e.tarih <= son);
  const tureGore: Record<string, number> = {};
  for (const e of liste) {
    const t = rozetBul(anahtardanKimlik(e.anahtar))?.type ?? "diger";
    tureGore[t] = (tureGore[t] ?? 0) + 1;
  }
  return { sayi: liste.length, tureGore, liste };
}
