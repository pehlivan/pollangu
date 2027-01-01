import { doneBirlestir } from "@/lib/ogrenme/ilerleme";
import { puanBirlestir, puanlarCoz, type CicekPuanlari } from "@/lib/ogrenme/cicekPuani";
import { zorlukBirlestir, zorlukCoz, zorlukSinirla, type ZorlukKaydi } from "./ilerleme";
import {
  IELTS_FLOWER_SAHNE_BASINA,
  IELTS_SAHNE_TURU_MADDE,
  IELTS_YAPRAK_SAYISI,
  ieltsOranBandi,
  type IeltsSahne,
  type IeltsVerisi,
} from "./ielts";
import { TOEFL_FLOWER_BECERILERI, cevaplanan, toeflFlowerBittiMi } from "./toeflIlerleme";

/*
 * IELTS Bahçesi ilerlemesi. YDS'den, TOEFL'dan ve dil kurslarından ayrıdır: seviyeyi, "Açılan çiçek" sayacını,
 * sulama serisini, XP'yi, ligi ve Kelime Bahçem'i değiştirmez. Kayıtta `sinav.ielts` alanında durur; girişliyse
 * ayrı `users/{uid}/sinav/ielts` belgesiyle eşitlenir.
 *
 * Alanlar TOEFL'daki anlamlarıyla: p çiçek puanları, d doğru yapraklar, b biten Flower'lar (Flower no → gün),
 * t son çalışma günü, z Zorlandıklarım, g Sahne no → Sahne'nin adım durumu. IELTS'e özel: h hedef band
 * (5.5 · 6 · 6.5 · 7), e sınav tarihi (YYYY-AA-GG), i ilk giriş ekranı geçildi (1).
 */

export type SahneDurumu = {
  /** Oku: soru başına ilk denemenin sonucu, "1" doğru, "0" yanlış, "-" cevaplanmadı (6 soru). */
  o?: string;
  /** Dinle (aynı biçim). */
  l?: string;
  /** Görev: konuşma bitti (gün no). */
  k?: number;
  /** Görev: yazma bitti (gün no). */
  y?: number;
  /** Soru Turu: Flower başına 3 soru, "1" / "0" / "-". */
  s?: string;
  /** Sahne Turu: 5 madde, "1" / "0". */
  r?: string;
  /** Sahne tamamlandı (gün no). */
  t?: number;
  /** Yazma geri bildiriminin band aralığı [alt, üst] (0–9). */
  w?: [number, number];
  /** Konuşma geri bildiriminin band aralığı [alt, üst]. */
  v?: [number, number];
};

/** Sahne (GT) ya da Dosya (Academic) ilerlemesinin ortak alanları. */
export type IeltsTemel = {
  p?: CicekPuanlari;
  d?: Record<string, number>;
  b?: Record<string, number>;
  t?: string;
  z?: Record<string, ZorlukKaydi>;
  g?: Record<string, SahneDurumu>;
};

export const IELTS_TURLERI = ["gt", "academic"] as const;
export type IeltsTuru = (typeof IELTS_TURLERI)[number];

/**
 * GT alanları üst düzeyde (geriye uyum); Academic'inki `academic` içinde aynı biçimle (g: Dosya no → durum; Dosya
 * Turu sonucu `r`'de). Hedef band, sınav tarihi ve ilk giriş ortaktır. `tur`: son seçilen sekme; varsa tür sorusu
 * cevaplanmıştır.
 */
export type IeltsIlerlemesi = IeltsTemel & {
  h?: number;
  e?: string;
  i?: number;
  academic?: IeltsTemel;
  tur?: IeltsTuru;
};

export const IELTS_HEDEFLER = [5.5, 6, 6.5, 7] as const;
export const IELTS_ADIMLARI = ["oku", "flower", "dinle", "gorev", "tur"] as const;
export type IeltsAdimi = (typeof IELTS_ADIMLARI)[number];
export const IELTS_ADIM_ADI: Record<IeltsAdimi, string> = {
  oku: "Oku",
  flower: "3 Flower",
  dinle: "Dinle",
  gorev: "Görev",
  tur: "Soru Turu",
};

const SONUC_DIZISI = /^[01-]{1,12}$/;
const TARIH = /^\d{4}-\d{2}-\d{2}$/;
const band = (x: unknown): [number, number] | undefined =>
  Array.isArray(x) &&
  x.length === 2 &&
  x.every((n) => typeof n === "number" && n >= 0 && n <= 9) &&
  (x[0] as number) <= (x[1] as number)
    ? [x[0] as number, x[1] as number]
    : undefined;
const gun = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x > 0 ? x : undefined);

function sahneCoz(ham: unknown): SahneDurumu | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const h = ham as Record<string, unknown>;
  const o: SahneDurumu = {};
  for (const k of ["o", "l", "s", "r"] as const)
    if (typeof h[k] === "string" && SONUC_DIZISI.test(h[k] as string)) o[k] = h[k] as string;
  for (const k of ["k", "y", "t"] as const) if (gun(h[k])) o[k] = gun(h[k]);
  if (band(h.w)) o.w = band(h.w);
  if (band(h.v)) o.v = band(h.v);
  return Object.keys(o).length ? o : undefined;
}

const tamsayiHaritasi = (ham: unknown): Record<string, number> | undefined => {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Record<string, number> = {};
  for (const [k, v] of Object.entries(ham)) if (typeof v === "number" && Number.isFinite(v)) o[k] = v;
  return Object.keys(o).length ? o : undefined;
};

function temelCoz(h: Record<string, unknown>): IeltsTemel {
  const o: IeltsTemel = {};
  const p = puanlarCoz(h.p);
  if (p) o.p = p;
  const d = tamsayiHaritasi(h.d);
  if (d) o.d = d;
  const b = tamsayiHaritasi(h.b);
  if (b) o.b = b;
  if (typeof h.t === "string" && TARIH.test(h.t)) o.t = h.t;
  const z = zorlukCoz(h.z);
  if (z) o.z = zorlukSinirla(z);
  if (h.g && typeof h.g === "object" && !Array.isArray(h.g)) {
    const g: Record<string, SahneDurumu> = {};
    for (const [no, v] of Object.entries(h.g)) {
      const c = /^\d{1,2}$/.test(no) ? sahneCoz(v) : undefined;
      if (c) g[no] = c;
    }
    if (Object.keys(g).length) o.g = g;
  }
  return o;
}

/** Saklanan (yerel ya da bulut) ham veriyi süzer; bozuk alanlar atılır. */
export function ieltsCoz(ham: unknown): IeltsIlerlemesi {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return {};
  const h = ham as Record<string, unknown>;
  const o: IeltsIlerlemesi = temelCoz(h);
  if (h.academic && typeof h.academic === "object" && !Array.isArray(h.academic)) {
    const a = temelCoz(h.academic as Record<string, unknown>);
    if (Object.keys(a).length) o.academic = a;
  }
  if ((IELTS_TURLERI as readonly unknown[]).includes(h.tur)) o.tur = h.tur as IeltsTuru;
  if (typeof h.h === "number" && (IELTS_HEDEFLER as readonly number[]).includes(h.h)) o.h = h.h;
  if (typeof h.e === "string" && TARIH.test(h.e)) o.e = h.e;
  if (h.i === 1) o.i = 1;
  return o;
}

const diziBirlestir = (a?: string, b?: string) => {
  if (!a || !b) return a ?? b;
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => (a[i] && a[i] !== "-" ? a[i] : (b[i] ?? a[i] ?? "-"))).join("");
};
const enKucuk = (a?: number, b?: number) => (a && b ? Math.min(a, b) : (a ?? b));

function sahneBirlestir(a: SahneDurumu | undefined, b: SahneDurumu | undefined): SahneDurumu | undefined {
  if (!a || !b) return a ?? b;
  const o: SahneDurumu = {};
  const ekle = <K extends keyof SahneDurumu>(k: K, v: SahneDurumu[K] | undefined) => {
    if (v !== undefined) o[k] = v;
  };
  ekle("o", diziBirlestir(a.o, b.o));
  ekle("l", diziBirlestir(a.l, b.l));
  ekle("k", enKucuk(a.k, b.k));
  ekle("y", enKucuk(a.y, b.y));
  ekle("s", diziBirlestir(a.s, b.s));
  ekle("r", a.r ?? b.r);
  ekle("t", enKucuk(a.t, b.t));
  ekle("w", a.w ?? b.w);
  ekle("v", a.v ?? b.v);
  return o;
}

function temelBirlestir(yerel: IeltsTemel, bulut: IeltsTemel): IeltsTemel {
  const o: IeltsTemel = {};
  const p = puanBirlestir(bulut.p, yerel.p);
  if (p) o.p = p;
  const d = doneBirlestir(bulut.d ?? {}, yerel.d ?? {}) as Record<string, number>;
  if (Object.keys(d).length) o.d = d;
  const b = { ...bulut.b, ...yerel.b };
  if (Object.keys(b).length) o.b = b;
  const t = [yerel.t, bulut.t].filter(Boolean).sort().at(-1);
  if (t) o.t = t;
  const z = zorlukBirlestir(bulut.z, yerel.z);
  if (z) o.z = z;
  const g: Record<string, SahneDurumu> = {};
  for (const no of new Set([...Object.keys(yerel.g ?? {}), ...Object.keys(bulut.g ?? {})])) {
    const c = sahneBirlestir(yerel.g?.[no], bulut.g?.[no]);
    if (c) g[no] = c;
  }
  if (Object.keys(g).length) o.g = g;
  return o;
}

/** Bu cihazdaki ilerleme ile hesaptakini birleştirir (bu cihazınki önce). */
export function ieltsBirlestir(yerel: IeltsIlerlemesi, bulut: IeltsIlerlemesi | null): IeltsIlerlemesi {
  if (!bulut) return yerel;
  const o: IeltsIlerlemesi = temelBirlestir(yerel, bulut);
  if (yerel.academic || bulut.academic) {
    const a = temelBirlestir(yerel.academic ?? {}, bulut.academic ?? {});
    if (Object.keys(a).length) o.academic = a;
  }
  const tur = yerel.tur ?? bulut.tur;
  if (tur) o.tur = tur;
  const h = yerel.h ?? bulut.h;
  if (h) o.h = h;
  const e = yerel.e ?? bulut.e;
  if (e) o.e = e;
  if (yerel.i || bulut.i) o.i = 1;
  return o;
}

/** Bir Sahne'nin durumunu değiştirir. */
export function sahneGuncelle<T extends IeltsTemel>(
  s: T,
  no: number,
  f: (p: SahneDurumu) => SahneDurumu,
  bugun?: string,
): T {
  const p = f(s.g?.[no] ?? {});
  return { ...s, g: { ...s.g, [no]: p }, ...(bugun ? { t: bugun } : {}) };
}

/** Sonuç dizisinde doğru sayısı. */
export const dogruSay = (dizi: string | undefined) => (dizi ?? "").replace(/[^1]/g, "").length;

/** Sahne'nin 5 adımının durumu: tamam mı. */
export function sahneAdimlari(s: IeltsIlerlemesi, sahne: IeltsSahne): Record<IeltsAdimi, boolean> {
  const g = s.g?.[sahne.no] ?? {};
  return {
    oku: cevaplanan(g.o) >= sahne.oku.sorular.length,
    flower: sahne.flowers.every((f) => s.b?.[f.no] !== undefined),
    dinle: cevaplanan(g.l) >= sahne.dinle.sorular.length,
    gorev: !!g.k && !!g.y,
    tur: !!g.t,
  };
}

/** Academic Dosyası'nın 5 adımı (GT'deki adlarla; `tur` = Soru Turu + Dosya Turu bitti). */
export function dosyaAdimlari(
  a: IeltsTemel | undefined,
  dosya: { no: number; flowers: { no: number }[] },
  soruSayisi: { oku: number; dinle: number },
): Record<IeltsAdimi, boolean> {
  const g = a?.g?.[dosya.no] ?? {};
  return {
    oku: cevaplanan(g.o) >= soruSayisi.oku,
    flower: dosya.flowers.every((f) => a?.b?.[f.no] !== undefined),
    dinle: cevaplanan(g.l) >= soruSayisi.dinle,
    gorev: !!g.k && !!g.y,
    tur: !!g.t,
  };
}

/** Adım açık mı: önceki adımların hepsi tamam (tamamlanan adım yeniden çalışılabilir). */
export const adimAcikMi = (durum: Record<IeltsAdimi, boolean>, adim: IeltsAdimi): boolean =>
  IELTS_ADIMLARI.slice(0, IELTS_ADIMLARI.indexOf(adim)).every((a) => durum[a]);

/** Sahne'nin sıradaki (ilk bitmemiş) adımı; hepsi bittiyse `null`. */
export const siradakiAdim = (durum: Record<IeltsAdimi, boolean>): IeltsAdimi | null =>
  IELTS_ADIMLARI.find((a) => !durum[a]) ?? null;

/** Sıradaki Sahne: bitmemiş ilk Sahne; hepsi bittiyse `null`. */
export const siradakiSahne = (s: IeltsIlerlemesi, v: Pick<IeltsVerisi, "sahneler">): IeltsSahne | null =>
  v.sahneler.find((p) => !s.g?.[p.no]?.t) ?? null;

/** IELTS Flower'ının becerileri: TOEFL'daki gibi Okuma, Yazma, Konuşma (Dinleme yok). */
export const IELTS_FLOWER_BECERILERI = TOEFL_FLOWER_BECERILERI;

/**
 * IELTS Flower'ı bitti: TOEFL kuralı, her beceride 4 doğru yaprak (`beceriEsigi`). Konuşma tanıma bu cihazda
 * çalışmıyorsa Konuşma aranmaz (`konusmaKullanilamaz` kuralı).
 */
export const ieltsFlowerBittiMi = (
  p: CicekPuanlari | undefined,
  anahtar: string,
  n = IELTS_YAPRAK_SAYISI,
  konusmaYok = false,
): boolean => toeflFlowerBittiMi(p, anahtar, n, konusmaYok);

/** Soru Turu dizisinin uzunluğu (Flower başına 3 soru). */
export const IELTS_SORU_TURU_UZUNLUK = IELTS_FLOWER_SAHNE_BASINA * 3;

/** Soru Turu ve Sahne Turu bitti mi; bittiyse Sahne tamamlanır. */
export const ieltsTurlarBittiMi = (g: SahneDurumu): boolean =>
  cevaplanan(g.s) >= IELTS_SORU_TURU_UZUNLUK && (g.r?.length ?? 0) >= IELTS_SAHNE_TURU_MADDE;

/* ---- Tahmini band ---- */

export const IELTS_TAHMIN_OKUMA_ESIGI = 20;
export const IELTS_TAHMIN_URETIM_ESIGI = 2;

export type IeltsBeceriTahmini = { band: number; veri: number } | null;
export type IeltsTahmini = {
  okuma: IeltsBeceriTahmini;
  dinleme: IeltsBeceriTahmini;
  yazma: IeltsBeceriTahmini;
  konusma: IeltsBeceriTahmini;
};

const yarimYuvarla = (x: number) => Math.round(x * 2) / 2;

/**
 * Tahmini band (resmi puan değildir). Okuma ve Dinleme en az 20 cevapla doğru oranından; Yazma ve Konuşma en az
 * 2 geri bildirimle, band aralıklarının ortalamasından. Veri yoksa o beceri `null`. Okuma ve Yazma seçili türün
 * (GT ya da Academic) kendi verisinden; Dinleme ve Konuşma iki türde aynı sınav bölümü olduğu için ortak veriden.
 */
export function ieltsTahmini(s: IeltsIlerlemesi, tur: IeltsTuru = "gt"): IeltsTahmini {
  const kendi = Object.values((tur === "academic" ? s.academic?.g : s.g) ?? {});
  const ortak = [...Object.values(s.g ?? {}), ...Object.values(s.academic?.g ?? {})];
  const say = (alan: "o" | "l") => {
    let n = 0;
    let d = 0;
    for (const g of alan === "o" ? kendi : ortak) {
      n += cevaplanan(g[alan]);
      d += dogruSay(g[alan]);
    }
    return n < IELTS_TAHMIN_OKUMA_ESIGI ? null : { band: ieltsOranBandi(d / n), veri: n };
  };
  const uretim = (alan: "w" | "v") => {
    const l = (alan === "w" ? kendi : ortak).flatMap((g) => (g[alan] ? [g[alan]!] : []));
    if (l.length < IELTS_TAHMIN_URETIM_ESIGI) return null;
    return { band: yarimYuvarla(l.reduce((t, [a, u]) => t + (a + u) / 2, 0) / l.length), veri: l.length };
  };
  return { okuma: say("o"), dinleme: say("l"), yazma: uretim("w"), konusma: uretim("v") };
}

/** Sınav tarihine kalan gün (bugün dahil değil); tarih yoksa ya da geçtiyse `null`. */
export function kalanGun(tarih: string | undefined, bugun: string): number | null {
  if (!tarih) return null;
  const f = Math.round((Date.parse(`${tarih}T12:00:00Z`) - Date.parse(`${bugun}T12:00:00Z`)) / 86_400_000);
  return f >= 0 ? f : null;
}
