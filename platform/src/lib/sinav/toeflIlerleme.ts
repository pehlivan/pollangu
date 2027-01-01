import { doneBirlestir } from "@/lib/ogrenme/ilerleme";
import {
  kayitCozCicek,
  PUAN_BECERILERI,
  puanBirlestir,
  puanlarCoz,
  type CicekPuanlari,
  type PuanBecerisi,
} from "@/lib/ogrenme/cicekPuani";
import { zorlukBirlestir, zorlukCoz, zorlukSinirla, type ZorlukKaydi } from "./ilerleme";
import {
  TOEFL_FLOWER_PARCA_BASINA,
  TOEFL_PARCA_TURU_KUTU,
  TOEFL_SIKLAR,
  type ToeflParca,
  type ToeflSik,
  type ToeflVerisi,
} from "./toefl";

/*
 * TOEFL Bahçesi ilerlemesi. YDS'den ve dil kurslarından tamamen ayrıdır: seviyeyi, "Açılan çiçek"
 * sayacını, sulama serisini, XP'yi, ligi ve Kelime Bahçem'i değiştirmez. Kayıtta `sinav.toefl`
 * alanında durur; girişliyse ayrı `users/{uid}/sinav/toefl` belgesiyle eşitlenir.
 *
 * Alanlar YDS'deki anlamlarıyla: p çiçek puanları, d doğru yapraklar, b biten Flower'lar (Flower no → gün),
 * t son çalışma günü, z Zorlandıklarım. Yeni tek alan `g`: Parça no → Parça'nın adım durumu.
 */

/** Ders bileşenine verilen seviye indeksi (30 Flower tek seviye). */
export const TOEFL_SEVIYESI = 0;

export type ParcaDurumu = {
  /** Oku cevapları: soru başına seçilen şık (A–D), cevaplanmamış "-". */
  o?: string;
  /** Dinle cevapları (aynı biçim). */
  l?: string;
  /** Görev: konuşma bitti (gün no). */
  k?: number;
  /** Görev: yazma bitti (gün no). */
  y?: number;
  /** Soru Turu: Flower başına 3 soru (Harf Tamamla, Cümle Kur, Cevabı Seç), "1" doğru, "0" yanlış, "-" yok. */
  s?: string;
  /** Parça Turu: 10 kutu, "1" / "0". */
  r?: string;
  /** Parça tamamlandı (gün no). */
  t?: number;
  /** Yazma geri bildiriminin bant aralığı [alt, üst] (son geri bildirim). */
  w?: [number, number];
  /** Konuşma geri bildirimlerinin ortalama bant aralığı [alt, üst]. */
  v?: [number, number];
};

export type ToeflIlerlemesi = {
  p?: CicekPuanlari;
  d?: Record<string, number>;
  b?: Record<string, number>;
  t?: string;
  z?: Record<string, ZorlukKaydi>;
  g?: Record<string, ParcaDurumu>;
};

export const TOEFL_ADIMLARI = ["oku", "flower", "dinle", "gorev", "tur"] as const;
export type ToeflAdimi = (typeof TOEFL_ADIMLARI)[number];
export const TOEFL_ADIM_ADI: Record<ToeflAdimi, string> = {
  oku: "Oku",
  flower: "3 Flower",
  dinle: "Dinle",
  gorev: "Görev",
  tur: "Soru Turu",
};

const CEVAP_DIZISI = /^[A-D-]{1,8}$/;
const SONUC_DIZISI = /^[01-]{1,12}$/;
const bant = (x: unknown): [number, number] | undefined =>
  Array.isArray(x) &&
  x.length === 2 &&
  x.every((n) => typeof n === "number" && n >= 1 && n <= 6) &&
  (x[0] as number) <= (x[1] as number)
    ? [x[0] as number, x[1] as number]
    : undefined;
const gun = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x > 0 ? x : undefined);

function parcaCoz(ham: unknown): ParcaDurumu | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const h = ham as Record<string, unknown>;
  const o: ParcaDurumu = {};
  if (typeof h.o === "string" && CEVAP_DIZISI.test(h.o)) o.o = h.o;
  if (typeof h.l === "string" && CEVAP_DIZISI.test(h.l)) o.l = h.l;
  if (gun(h.k)) o.k = gun(h.k);
  if (gun(h.y)) o.y = gun(h.y);
  if (typeof h.s === "string" && SONUC_DIZISI.test(h.s)) o.s = h.s;
  if (typeof h.r === "string" && SONUC_DIZISI.test(h.r)) o.r = h.r;
  if (gun(h.t)) o.t = gun(h.t);
  if (bant(h.w)) o.w = bant(h.w);
  if (bant(h.v)) o.v = bant(h.v);
  return Object.keys(o).length ? o : undefined;
}

const tamsayiHaritasi = (ham: unknown): Record<string, number> | undefined => {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Record<string, number> = {};
  for (const [k, v] of Object.entries(ham)) if (typeof v === "number" && Number.isFinite(v)) o[k] = v;
  return Object.keys(o).length ? o : undefined;
};

/** Saklanan (yerel ya da bulut) ham veriyi süzer; bozuk alanlar atılır. */
export function toeflCoz(ham: unknown): ToeflIlerlemesi {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return {};
  const h = ham as Record<string, unknown>;
  const o: ToeflIlerlemesi = {};
  const p = puanlarCoz(h.p);
  if (p) o.p = p;
  const d = tamsayiHaritasi(h.d);
  if (d) o.d = d;
  const b = tamsayiHaritasi(h.b);
  if (b) o.b = b;
  if (typeof h.t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(h.t)) o.t = h.t;
  const z = zorlukCoz(h.z);
  if (z) o.z = zorlukSinirla(z);
  if (h.g && typeof h.g === "object" && !Array.isArray(h.g)) {
    const g: Record<string, ParcaDurumu> = {};
    for (const [no, v] of Object.entries(h.g)) {
      const c = /^\d{1,2}$/.test(no) ? parcaCoz(v) : undefined;
      if (c) g[no] = c;
    }
    if (Object.keys(g).length) o.g = g;
  }
  return o;
}

/** İki cevap dizisinden her soruda cevaplanmış olanı alır (ikisi de cevapladıysa `a`). */
const diziBirlestir = (a?: string, b?: string) => {
  if (!a || !b) return a ?? b;
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => (a[i] && a[i] !== "-" ? a[i] : (b[i] ?? a[i] ?? "-"))).join("");
};
const enKucuk = (a?: number, b?: number) => (a && b ? Math.min(a, b) : (a ?? b));

/** Parça durumlarını birleştirir: cevaplar soru soru, bitiş günlerinde ilki, bantta bu cihazınki. */
function parcaBirlestir(a: ParcaDurumu | undefined, b: ParcaDurumu | undefined): ParcaDurumu | undefined {
  if (!a || !b) return a ?? b;
  const o: ParcaDurumu = {};
  const ekle = <K extends keyof ParcaDurumu>(k: K, v: ParcaDurumu[K] | undefined) => {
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

/** Bu cihazdaki ilerleme ile hesaptakini birleştirir (bu cihazınki önce). */
export function toeflBirlestir(yerel: ToeflIlerlemesi, bulut: ToeflIlerlemesi | null): ToeflIlerlemesi {
  if (!bulut) return yerel;
  const o: ToeflIlerlemesi = {};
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
  const g: Record<string, ParcaDurumu> = {};
  for (const no of new Set([...Object.keys(yerel.g ?? {}), ...Object.keys(bulut.g ?? {})])) {
    const c = parcaBirlestir(yerel.g?.[no], bulut.g?.[no]);
    if (c) g[no] = c;
  }
  if (Object.keys(g).length) o.g = g;
  return o;
}

/** Bir Parça'nın durumunu değiştirir. */
export function parcaGuncelle(
  s: ToeflIlerlemesi,
  no: number,
  f: (p: ParcaDurumu) => ParcaDurumu,
  bugun?: string,
): ToeflIlerlemesi {
  const p = f(s.g?.[no] ?? {});
  return { ...s, g: { ...s.g, [no]: p }, ...(bugun ? { t: bugun } : {}) };
}

/** Cevap dizisine bir soru yazar ("-B--" gibi). */
export function cevapDizisiYaz(dizi: string | undefined, n: number, i: number, deger: string): string {
  const a = (dizi ?? "").padEnd(n, "-").slice(0, n).split("");
  a[i] = deger;
  return a.join("");
}

/** Cevaplanmış soru sayısı. */
export const cevaplanan = (dizi: string | undefined) => (dizi ?? "").replace(/-/g, "").length;

/** Bir soru dizisinin doğru sayısı (Oku/Dinle: şık, doğru şıklarla karşılaştırılır). */
export function dogruSayisi(dizi: string | undefined, sorular: { dogru: ToeflSik }[]): number {
  return sorular.filter((q, i) => dizi?.[i] === q.dogru).length;
}

/** Flower'ın kalıp indeksi (seviyedeki sıra): Flower no − 1. */
export const flowerIndeksi = (flowerNo: number) => flowerNo - 1;

/** Her beceride dolan (doğru cevaplanan) yaprak sayısı. */
export function beceriDolu(p: CicekPuanlari | undefined, anahtar: string, n: number): Record<PuanBecerisi, number> {
  const { sonuc } = kayitCozCicek(p?.[anahtar], n);
  return Object.fromEntries(PUAN_BECERILERI.map((b) => [b, sonuc[b].filter((x) => x > 0).length])) as Record<
    PuanBecerisi,
    number
  >;
}

/**
 * TOEFL Flower'ının becerileri: Okuma, Yazma, Konuşma. Dinleme yok (YDS'deki gibi Öğren yeter; Parça'nın
 * kendi Dinle adımı var).
 */
export const TOEFL_FLOWER_BECERILERI: readonly PuanBecerisi[] = ["reading", "writing", "speaking"];

/** Bir becerinin "tamam" sayılması için gereken doğru yaprak sayısı; 4. doğrudan sonra ara ekran çıkar. */
export const TOEFL_BECERI_ESIGI = 4;

/** Becerinin eşiği (yaprak sayısı 4'ten azsa hepsi). */
export const beceriEsigi = (n: number) => Math.min(TOEFL_BECERI_ESIGI, n);

/** Bu yaprak bu beceride daha önce doğru cevaplanmış mı. */
export function yaprakDoluMu(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  beceri: PuanBecerisi,
  i: number,
): boolean {
  return (kayitCozCicek(p?.[anahtar], n).sonuc[beceri][i] ?? 0) > 0;
}

/**
 * Bu doğru cevapla beceri eşiğe (4 doğru yaprak) ilk kez ulaşıyor mu: ara ekran ("sıradaki beceriye geç
 * ya da devam et") bunun üzerine çıkar. Zaten dolu yaprağı yeniden doğru cevaplamak sayıyı artırmaz.
 */
export function esikAsildiMi(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  beceri: PuanBecerisi,
  i: number,
): boolean {
  const once = beceriDolu(p, anahtar, n)[beceri];
  const sonra = once + (yaprakDoluMu(p, anahtar, n, beceri, i) ? 0 : 1);
  return once < beceriEsigi(n) && sonra >= beceriEsigi(n);
}

/**
 * TOEFL Flower'ı bitti: üç becerinin (Okuma, Yazma, Konuşma) her birinde en az 4 doğru yaprak. Konuşma
 * tanıma bu cihazda çalışmıyorsa Konuşma aranmaz (Yazma zaten gerekir; `konusmaKullanilamaz` kuralı).
 */
export function toeflFlowerBittiMi(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  konusmaYok = false,
): boolean {
  const d = beceriDolu(p, anahtar, n);
  return TOEFL_FLOWER_BECERILERI.every((b) => (b === "speaking" && konusmaYok) || d[b] >= beceriEsigi(n));
}

/**
 * Sıralı beceri kilidi (IELTS Academic Flower'ı, 2027-01 Mustafa): Okuma → Yazma → Konuşma; bir beceri,
 * önceki becerilerin her birinde 4 doğru yaprak (eşik) olunca açılır. Dönen kümede kilitli beceriler var.
 */
export function siraliKilitliBeceriler(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  beceriler: readonly PuanBecerisi[] = TOEFL_FLOWER_BECERILERI,
): Set<PuanBecerisi> {
  const d = beceriDolu(p, anahtar, n);
  const kilitli = new Set<PuanBecerisi>();
  beceriler.forEach((b, i) => {
    if (beceriler.slice(0, i).some((o) => d[o] < beceriEsigi(n))) kilitli.add(b);
  });
  return kilitli;
}

/** Sıralı kilitte açılışta seçilecek beceri: eşiğe ulaşmamış ilk beceri, hepsi tamamsa ilki. */
export function siraliIlkBeceri(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  beceriler: readonly PuanBecerisi[] = TOEFL_FLOWER_BECERILERI,
): PuanBecerisi {
  const d = beceriDolu(p, anahtar, n);
  return beceriler.find((b) => d[b] < beceriEsigi(n)) ?? beceriler[0]!;
}

/** Parça'nın 5 adımının durumu: tamam mı. */
export function parcaAdimlari(s: ToeflIlerlemesi, parca: ToeflParca): Record<ToeflAdimi, boolean> {
  const g = s.g?.[parca.no] ?? {};
  return {
    oku: cevaplanan(g.o) >= parca.oku.sorular.length,
    flower: parca.flowers.every((f) => s.b?.[f.no] !== undefined),
    dinle: cevaplanan(g.l) >= parca.dinle.sorular.length,
    gorev: !!g.k && !!g.y,
    tur: !!g.t,
  };
}

/** Adım açık mı: önceki adımların hepsi tamam (tamamlanan adım yeniden çalışılabilir). */
export function adimAcikMi(durum: Record<ToeflAdimi, boolean>, adim: ToeflAdimi): boolean {
  return TOEFL_ADIMLARI.slice(0, TOEFL_ADIMLARI.indexOf(adim)).every((a) => durum[a]);
}

/** Parça'nın sıradaki (ilk bitmemiş) adımı; hepsi bittiyse `null`. */
export const siradakiAdim = (durum: Record<ToeflAdimi, boolean>): ToeflAdimi | null =>
  TOEFL_ADIMLARI.find((a) => !durum[a]) ?? null;

/** Sıradaki Parça: bitmemiş ilk Parça; hepsi bittiyse `null`. */
export function siradakiParca(s: ToeflIlerlemesi, v: Pick<ToeflVerisi, "parcalar">): ToeflParca | null {
  return v.parcalar.find((p) => !s.g?.[p.no]?.t) ?? null;
}

/** Soru Turu dizisinin uzunluğu (Flower başına 3 soru). */
export const SORU_TURU_UZUNLUK = TOEFL_FLOWER_PARCA_BASINA * 3;

/** Soru Turu ve Parça Turu bitti mi; bittiyse Parça tamamlanır. */
export function turlarBittiMi(g: ParcaDurumu): boolean {
  return cevaplanan(g.s) >= SORU_TURU_UZUNLUK && (g.r?.length ?? 0) >= TOEFL_PARCA_TURU_KUTU;
}

/* ---- Tahmini seviye ---- */

export const TAHMIN_OKUMA_ESIGI = 20;
export const TAHMIN_URETIM_ESIGI = 2;

/** Okuma/Dinleme doğru oranından 1–6 bant (Pollangu'nun kaba ölçüsü, ETS ölçeğiyle doğrulanmadı). */
export function oranBandi(oran: number): number {
  if (oran < 0.4) return 2;
  if (oran < 0.55) return 3;
  if (oran < 0.7) return 3.5;
  if (oran < 0.85) return 4.5;
  return 5;
}

/** 1–6 bandın yaklaşık CEFR karşılığı. */
export function bantCefr(b: number): string {
  if (b >= 6) return "C2";
  if (b >= 5) return "C1";
  if (b >= 4) return "B2";
  if (b >= 3) return "B1";
  if (b >= 2) return "A2";
  return "A1";
}

export type BeceriTahmini = { bant: number; cefr: string; veri: number } | null;
export type ToeflTahmini = {
  okuma: BeceriTahmini;
  dinleme: BeceriTahmini;
  yazma: BeceriTahmini;
  konusma: BeceriTahmini;
};

const yarimYuvarla = (x: number) => Math.round(x * 2) / 2;

/**
 * Tahmini seviye (resmi puan değildir). Okuma ve Dinleme en az 20 cevapla doğru oranından; Yazma ve
 * Konuşma en az 2 yapay zekâ geri bildirimiyle, bant aralıklarının ortalamasından. Veri yoksa o beceri `null`.
 */
export function toeflTahmini(s: ToeflIlerlemesi, v: Pick<ToeflVerisi, "parcalar">): ToeflTahmini {
  const say = (alan: "o" | "l") => {
    let n = 0;
    let d = 0;
    for (const p of v.parcalar) {
      const dizi = s.g?.[p.no]?.[alan];
      const sorular = alan === "o" ? p.oku.sorular : p.dinle.sorular;
      n += cevaplanan(dizi);
      d += dogruSayisi(dizi, sorular);
    }
    if (n < TAHMIN_OKUMA_ESIGI) return null;
    const bnt = oranBandi(d / n);
    return { bant: bnt, cefr: bantCefr(bnt), veri: n };
  };
  const uretim = (alan: "w" | "v") => {
    const l = Object.values(s.g ?? {}).flatMap((g) => (g[alan] ? [g[alan]!] : []));
    if (l.length < TAHMIN_URETIM_ESIGI) return null;
    const bnt = yarimYuvarla(l.reduce((t, [a, u]) => t + (a + u) / 2, 0) / l.length);
    return { bant: bnt, cefr: bantCefr(bnt), veri: l.length };
  };
  return { okuma: say("o"), dinleme: say("l"), yazma: uretim("w"), konusma: uretim("v") };
}

/** Bir şıkkın sırası (A → 0). */
export const sikIndeksi = (s: ToeflSik) => TOEFL_SIKLAR.indexOf(s);
