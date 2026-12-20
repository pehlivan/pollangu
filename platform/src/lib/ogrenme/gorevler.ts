import { BECERI_HARFI, SAYAC, type Istat } from "@/lib/uygulama/istat";
import type { Beceri } from "@/lib/uygulama/kayit";
import { gununYapraklari } from "./gunluk";
import type { Ilerleme } from "./ilerleme";

/**
 * Günlük 3 görev. Görevler tarihten (gün numarası) deterministik seçilir: aynı gün her cihazda aynı
 * üç görev. İlerleme yalnız var olan verilerden hesaplanır: bugün sulanan yapraklar (`done`) ve günlük
 * beceri sayaçları ile bugünkü XP (`istat`; Kovan/YDS bunlara yazmaz, dolayısıyla sayılmaz).
 *
 * Ödül: biten her görev "Topla" ile +5 güneş, üçü de toplanınca +10 ek güneş. Ödül yalnız toplam XP'ye
 * eklenir; günlük istatistiğe (`istat.x`) yazılmaz, bu yüzden haftalık lige ve "güneş topla" görevine
 * yansımaz. Kayıt yalnız "alındı" işaretidir: rozet kaydının `g` alanı `{ d: gün, a: bit maskesi }`
 * (bit 0–2 görevler, bit 3 üçünün ek ödülü).
 */
export const GOREV_ODULU = 5;
export const HEPSI_ODULU = 10;
export const HEPSI_BITI = 8;

export type GunVerisi = {
  /** Bugün sulanan yaprak. */
  yaprak: number;
  /** Bugün derslerde kazanılan XP (istatistik). */
  xp: number;
  /** Bugünkü doğru cevaplar, beceri başına. */
  dogru: Record<Beceri, number>;
  /** Bugün baştan sona bitirilen çiçek turu (herhangi bir beceride). */
  biten: number;
};

export type Gorev = {
  id: string;
  /** Aynı türden iki görev aynı gün gelmez. */
  tur: string;
  zorluk: "kolay" | "orta";
  metin: string;
  hedef: number;
  olc: (v: GunVerisi) => number;
  /** Konuşma tanıma çalışmıyorsa verilmez. */
  konusma?: true;
};

export const GOREVLER: readonly Gorev[] = [
  { id: "sula4", tur: "sula", zorluk: "kolay", metin: "4 yaprak sula", hedef: 4, olc: (v) => v.yaprak },
  { id: "gunes15", tur: "gunes", zorluk: "kolay", metin: "15 güneş topla", hedef: 15, olc: (v) => v.xp },
  { id: "dinle3", tur: "dinle", zorluk: "kolay", metin: "Dinlemede 3 doğru", hedef: 3, olc: (v) => v.dogru.listening },
  { id: "oku3", tur: "oku", zorluk: "kolay", metin: "Okumada 3 doğru", hedef: 3, olc: (v) => v.dogru.reading },
  { id: "sula8", tur: "sula", zorluk: "orta", metin: "8 yaprak sula", hedef: 8, olc: (v) => v.yaprak },
  { id: "gunes40", tur: "gunes", zorluk: "orta", metin: "40 güneş topla", hedef: 40, olc: (v) => v.xp },
  { id: "yaz3", tur: "yaz", zorluk: "orta", metin: "Yazmada 3 doğru", hedef: 3, olc: (v) => v.dogru.writing },
  {
    id: "konus2",
    tur: "konus",
    zorluk: "orta",
    metin: "2 yaprak konuş",
    hedef: 2,
    olc: (v) => v.dogru.speaking,
    konusma: true,
  },
  { id: "bitir1", tur: "bitir", zorluk: "orta", metin: "Bir çiçeği baştan sona bitir", hedef: 1, olc: (v) => v.biten },
];

/** Gün numarasından tekrarlanabilir sözde rastgele sayılar (mulberry32). */
function rastgele(tohum: number) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Günün 3 görevi: bir kolay, bir orta, bir de kalanlardan; türleri farklı. `konusmaYok` ise konuşma
 * görevi aynı sırada, seçilmemiş türden başka bir görevle değişir (öbür görevlerin yeri kaymaz).
 */
export function gunlukGorevler(gun: number, secenek: { konusmaYok?: boolean } = {}): Gorev[] {
  const r = rastgele(gun * 2654435761);
  const sec = (aday: readonly Gorev[]) => aday[Math.floor(r() * aday.length)]!;
  const secilen: Gorev[] = [];
  const turler = () => new Set(secilen.map((g) => g.tur));
  secilen.push(sec(GOREVLER.filter((g) => g.zorluk === "kolay")));
  secilen.push(sec(GOREVLER.filter((g) => g.zorluk === "orta" && !turler().has(g.tur))));
  secilen.push(sec(GOREVLER.filter((g) => !turler().has(g.tur))));
  if (!secenek.konusmaYok) return secilen;
  return secilen.map((g) => {
    if (!g.konusma) return g;
    const t = turler();
    return GOREVLER.find((x) => x.zorluk === g.zorluk && !x.konusma && !t.has(x.tur))!;
  });
}

/** Bugünün görev ölçüleri. */
export function gunVerisi(g: Pick<Ilerleme, "done"> & { istat?: Istat }, gun: number): GunVerisi {
  const ist = g.istat?.[String(gun)];
  const dogru = { listening: 0, reading: 0, writing: 0, speaking: 0 } as Record<Beceri, number>;
  let biten = 0;
  for (const [anahtar, s] of Object.entries(ist?.b ?? {})) {
    const beceri = (Object.keys(BECERI_HARFI) as Beceri[]).find((b) => BECERI_HARFI[b] === anahtar.slice(1));
    if (beceri) dogru[beceri] += s[SAYAC.dogru];
    biten += s[SAYAC.biten];
  }
  return { yaprak: gununYapraklari(g as Ilerleme, gun), xp: ist?.x ?? 0, dogru, biten };
}

export type GorevKaydi = { d: number; a: number };

/** Ham veriden "alındı" işareti; bozuksa `undefined`. */
export function gorevKaydiCoz(ham: unknown): GorevKaydi | undefined {
  if (!ham || typeof ham !== "object") return undefined;
  const h = ham as Record<string, unknown>;
  if (typeof h.d !== "number" || !Number.isInteger(h.d) || typeof h.a !== "number") return undefined;
  if (!Number.isInteger(h.a) || h.a < 0 || h.a > 15) return undefined;
  return { d: h.d, a: h.a };
}

/** Bugünün alındı maskesi (başka güne aitse 0). */
export const alinanlar = (k: GorevKaydi | undefined, gun: number) => (k?.d === gun ? k.a : 0);

export type GorevDurumu = { gorev: Gorev; deger: number; tamam: boolean; alindi: boolean };

export function gorevDurumlari(
  g: Pick<Ilerleme, "done"> & { istat?: Istat },
  kayit: GorevKaydi | undefined,
  gun: number,
  secenek: { konusmaYok?: boolean } = {},
): { gorevler: GorevDurumu[]; hepsiAlindi: boolean } {
  const v = gunVerisi(g, gun);
  const a = alinanlar(kayit, gun);
  const gorevler = gunlukGorevler(gun, secenek).map((gorev, i) => {
    const deger = Math.min(gorev.hedef, gorev.olc(v));
    return { gorev, deger, tamam: deger >= gorev.hedef, alindi: (a & (1 << i)) !== 0 };
  });
  return { gorevler, hepsiAlindi: (a & HEPSI_BITI) !== 0 };
}

/**
 * `i`. görevin ödülünü alır. Görev bitmemişse ya da zaten alındıysa hiçbir şey değişmez (`xp` 0).
 * Üç görev de alınınca ek ödül aynı anda verilir.
 */
export function gorevOdulunuAl(
  g: Pick<Ilerleme, "done"> & { istat?: Istat },
  kayit: GorevKaydi | undefined,
  gun: number,
  i: number,
  secenek: { konusmaYok?: boolean } = {},
): { kayit: GorevKaydi | undefined; xp: number; hepsi: boolean } {
  const { gorevler } = gorevDurumlari(g, kayit, gun, secenek);
  const d = gorevler[i];
  if (!d || !d.tamam || d.alindi) return { kayit, xp: 0, hepsi: false };
  let a = alinanlar(kayit, gun) | (1 << i);
  let xp = GOREV_ODULU;
  let hepsi = false;
  if ((a & 7) === 7 && !(a & HEPSI_BITI)) {
    a |= HEPSI_BITI;
    xp += HEPSI_ODULU;
    hepsi = true;
  }
  return { kayit: { d: gun, a }, xp, hepsi };
}

/** İki cihazın işareti: yeni gün kalır; aynı günse alınanlar birleşir. */
export function gorevKaydiBirlestir(a?: GorevKaydi, b?: GorevKaydi): GorevKaydi | undefined {
  if (!a) return b;
  if (!b) return a;
  if (a.d !== b.d) return a.d > b.d ? a : b;
  return { d: a.d, a: a.a | b.a };
}
