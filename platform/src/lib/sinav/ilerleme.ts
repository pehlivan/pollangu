import { doneBirlestir } from "@/lib/ogrenme/ilerleme";
import { kayitCozCicek, puanBirlestir, puanlarCoz, type CicekPuanlari } from "@/lib/ogrenme/cicekPuani";
import { SIKLAR, soruTurleri, YDS_TUR_SORU_SAYISI, type Sik, type YdsVerisi } from "./yds";

/*
 * Sınav ilerlemesi (YDS Bahçesi). Dil kurslarının ilerlemesinden tamamen ayrıdır: seviyeyi,
 * "Açılan çiçek" sayacını, sulama serisini, XP'yi ve ligi değiştirmez. Kayıtta `sinav.yds`
 * alanında durur; girişliyse ayrı `users/{uid}/sinav/yds` belgesiyle eşitlenir.
 */

/** Ders bileşenine verilen seviye indeksi (sınav Flower'ları tek seviye sayılır). */
export const SINAV_SEVIYESI = 0;

export type SinavIlerlemesi = {
  /** Çiçek puanları (dil kurslarındakiyle aynı biçim; anahtar `0|Grup|Kalıp`). */
  p?: CicekPuanlari;
  /** Doğru cevaplanan yapraklar: `0|Grup|tam cümle` → gün numarası. */
  d?: Record<string, number>;
  /** Biten Flower turları: Flower no → gün numarası. Soru Turu bununla açılır. */
  b?: Record<string, number>;
  /** Soru Turu cevapları: soru id → son seçilen şık + "1" (doğru) ya da "0" (yanlış): "E1". */
  c?: Record<string, string>;
  /** Son çalışma günü (YYYY-AA-GG). */
  t?: string;
  /** Zorlandıklarım (Petek Defteri): girdi id → kayıt (bkz. defter.ts). */
  z?: Record<string, ZorlukKaydi>;
};

/** Neden listede: Soru Turu'nda yanlış, Oku'da 2. denemede, elle işaret. */
/** s Soru Turu yanlışı, o Oku 2. deneme, m elle işaret; IELTS: y neredeyse doğru (yazım), k kelime sınırı. */
export type ZorlukNedeni = "s" | "o" | "m" | "y" | "k";
/** `z` kaydı: g = son değişiklik günü (gün no), d = art arda "Hatırladım", k = neden. */
export type ZorlukKaydi = { g: number; d: number; k: ZorlukNedeni };

/** Art arda bu kadar "Hatırladım" denen girdi listeden çıkar. */
export const ZORLUK_CIKIS = 2;
/** `z` en fazla bu kadar kayıt tutar (Firestore kuralı da aynı sınırı denetler). */
export const ZORLUK_AZAMI = 500;

/** Ham `z` alanını süzer. */
export function zorlukCoz(ham: unknown): Record<string, ZorlukKaydi> | undefined {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Record<string, ZorlukKaydi> = {};
  for (const [id, v] of Object.entries(ham)) {
    if (!v || typeof v !== "object") continue;
    const { g, d, k } = v as Record<string, unknown>;
    if (
      typeof g === "number" &&
      Number.isInteger(g) &&
      typeof d === "number" &&
      Number.isInteger(d) &&
      d >= 0 &&
      (k === "s" || k === "o" || k === "m" || k === "y" || k === "k")
    )
      o[id] = { g, d: Math.min(d, ZORLUK_CIKIS), k };
  }
  return Object.keys(o).length ? o : undefined;
}

/** İki cihazın `z` kaydını birleştirir: girdi başına son değiştirilen (g büyük) kalır; aynı gün büyük d. */
export function zorlukBirlestir(
  a: Record<string, ZorlukKaydi> | undefined,
  b: Record<string, ZorlukKaydi> | undefined,
): Record<string, ZorlukKaydi> | undefined {
  if (!a) return b;
  if (!b) return a;
  const o = { ...a };
  for (const [id, y] of Object.entries(b)) {
    const x = o[id];
    if (!x || y.g > x.g || (y.g === x.g && y.d > x.d)) o[id] = y;
  }
  return zorlukSinirla(o);
}

/** Sınırı aşarsa önce listeden çıkmış en eski kayıtlar atılır. */
export function zorlukSinirla(z: Record<string, ZorlukKaydi>): Record<string, ZorlukKaydi> {
  const e = Object.entries(z);
  if (e.length <= ZORLUK_AZAMI) return z;
  e.sort(([, x], [, y]) => Number(x.d < ZORLUK_CIKIS) - Number(y.d < ZORLUK_CIKIS) || x.g - y.g);
  return Object.fromEntries(e.slice(e.length - ZORLUK_AZAMI));
}

const tamsayiHaritasi = (ham: unknown): Record<string, number> | undefined => {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return undefined;
  const o: Record<string, number> = {};
  for (const [k, v] of Object.entries(ham)) if (typeof v === "number" && Number.isFinite(v)) o[k] = v;
  return Object.keys(o).length ? o : undefined;
};

const CEVAP = new RegExp(`^[${SIKLAR.join("")}][01]$`);

/** Saklanan (yerel ya da bulut) ham veriyi süzer; bozuk alanlar atılır. */
export function sinavCoz(ham: unknown): SinavIlerlemesi {
  if (!ham || typeof ham !== "object" || Array.isArray(ham)) return {};
  const h = ham as Record<string, unknown>;
  const o: SinavIlerlemesi = {};
  const p = puanlarCoz(h.p);
  if (p) o.p = p;
  const d = tamsayiHaritasi(h.d);
  if (d) o.d = d;
  const b = tamsayiHaritasi(h.b);
  if (b) o.b = b;
  if (h.c && typeof h.c === "object" && !Array.isArray(h.c)) {
    const c = Object.fromEntries(
      Object.entries(h.c).filter((e): e is [string, string] => typeof e[1] === "string" && CEVAP.test(e[1])),
    );
    if (Object.keys(c).length) o.c = c;
  }
  if (typeof h.t === "string" && /^\d{4}-\d{2}-\d{2}$/.test(h.t)) o.t = h.t;
  const z = zorlukCoz(h.z);
  if (z) o.z = zorlukSinirla(z);
  return o;
}

/**
 * Bu cihazdaki ilerleme ile hesaptakini birleştirir: yapraklar ve biten turlar birleşir,
 * çiçek puanında her cümlenin en iyisi kalır; aynı sorunun cevabında bu cihazınki (en son) geçer.
 */
export function sinavBirlestir(yerel: SinavIlerlemesi, bulut: SinavIlerlemesi | null): SinavIlerlemesi {
  if (!bulut) return yerel;
  const o: SinavIlerlemesi = {};
  const p = puanBirlestir(bulut.p, yerel.p);
  if (p) o.p = p;
  const d = doneBirlestir(bulut.d ?? {}, yerel.d ?? {}) as Record<string, number>;
  if (Object.keys(d).length) o.d = d;
  const b = { ...bulut.b, ...yerel.b };
  if (Object.keys(b).length) o.b = b;
  const c = { ...bulut.c, ...yerel.c };
  if (Object.keys(c).length) o.c = c;
  const t = [yerel.t, bulut.t].filter(Boolean).sort().at(-1);
  if (t) o.t = t;
  const z = zorlukBirlestir(bulut.z, yerel.z);
  if (z) o.z = z;
  return o;
}

/** Soru Turu cevabını yazar (son cevap geçerli). */
export function cevapYaz(s: SinavIlerlemesi, soruId: number, sik: Sik, dogru: boolean, gun: string): SinavIlerlemesi {
  return { ...s, c: { ...s.c, [soruId]: `${sik}${dogru ? 1 : 0}` }, t: gun };
}

/** Bir sorunun kayıtlı cevabı. */
export function cevapOku(s: SinavIlerlemesi, soruId: number): { sik: Sik; dogru: boolean } | null {
  const c = s.c?.[soruId];
  return c ? { sik: c[0] as Sik, dogru: c[1] === "1" } : null;
}

/** Flower'ın bir turu bitti mi (Soru Turu açık mı)? */
export const turBittiMi = (s: SinavIlerlemesi, flowerNo: number): boolean => s.b?.[flowerNo] !== undefined;

/** Flower'ın Soru Turu sonucu: kaç soru cevaplandı, kaçı doğru. */
export function soruTuruSonucu(s: SinavIlerlemesi, v: Pick<YdsVerisi, "sorular">, flowerNo: number) {
  const sorular = v.sorular.filter((q) => q.flower === flowerNo);
  const cevaplar = sorular.map((q) => cevapOku(s, q.id)).filter((c) => c !== null);
  return { toplam: sorular.length, cevaplanan: cevaplar.length, dogru: cevaplar.filter((c) => c.dogru).length };
}

/** Flower tamamlandı mı: turu bitti ve Soru Turu'nun tüm soruları cevaplandı. */
export function flowerTamamMi(s: SinavIlerlemesi, v: Pick<YdsVerisi, "sorular">, flowerNo: number): boolean {
  return turBittiMi(s, flowerNo) && soruTuruSonucu(s, v, flowerNo).cevaplanan >= YDS_TUR_SORU_SAYISI;
}

/**
 * "Bugünün bahçesi": sıradaki adım. Turu bitmemiş ilk Flower (önce Flower), ya da turu bitmiş ama
 * Soru Turu yarım kalmış ilk Flower (önce Soru Turu). Hepsi bittiyse `null`.
 */
export function siradaki(s: SinavIlerlemesi, v: YdsVerisi): { flower: number; adim: "flower" | "tur" } | null {
  for (const f of v.flowerlar) {
    if (!turBittiMi(s, f.no)) return { flower: f.no, adim: "flower" };
    if (!flowerTamamMi(s, v, f.no)) return { flower: f.no, adim: "tur" };
  }
  return null;
}

export type TurOrani = { tur: string; dogru: number; cevaplanan: number; oran: number | null };

/** YDS soru türü başına Soru Turu doğru oranı (Flower'ın `yds_soru_turu` alanına göre). */
export function turOranlari(s: SinavIlerlemesi, v: YdsVerisi): TurOrani[] {
  return soruTurleri(v.flowerlar).map((tur) => {
    const no = new Set(v.flowerlar.filter((f) => f.yds_soru_turu === tur).map((f) => f.no));
    const cevaplar = v.sorular
      .filter((q) => no.has(q.flower))
      .map((q) => cevapOku(s, q.id))
      .filter((c) => c !== null);
    const dogru = cevaplar.filter((c) => c.dogru).length;
    return { tur, dogru, cevaplanan: cevaplar.length, oran: cevaplar.length ? dogru / cevaplar.length : null };
  });
}

/** Soru türü çiçeğinin durumu: %65+ açık, %50–64 yarı açık, altı ya da hiç cevap yoksa kapalı. */
export function turCicegi(oran: number | null): "acik" | "yari" | "kapali" {
  if (oran === null) return "kapali";
  return oran >= 0.65 ? "acik" : oran >= 0.5 ? "yari" : "kapali";
}

/** Tahmini puan için gereken en az cevap. */
export const TAHMIN_ESIGI = 30;

/**
 * Tahmini YDS puan aralığı (resmi değil): doğru oranı × 100 (80 soru × 1,25 puan), ±5 puan.
 * En az 30 cevap yoksa `null`.
 */
export function tahminiPuan(s: SinavIlerlemesi): { alt: number; ust: number; cevap: number } | null {
  const c = Object.values(s.c ?? {});
  if (c.length < TAHMIN_ESIGI) return null;
  const p = (c.filter((x) => x[1] === "1").length / c.length) * 100;
  return { alt: Math.max(0, Math.round(p - 5)), ust: Math.min(100, Math.round(p + 5)), cevap: c.length };
}

/** En zayıf iki soru türü (en az bir cevabı olanlar arasında, en düşük oran). */
export function enZayifTurler(oranlar: TurOrani[], adet = 2): TurOrani[] {
  return oranlar
    .filter((o) => o.oran !== null)
    .sort((a, b) => a.oran! - b.oran! || b.cevaplanan - a.cevaplanan)
    .slice(0, adet);
}

/** Günün işi bitti mi: bugün (gün no) turu biten ve Soru Turu da tamamlanmış en az bir Flower var. */
export function bugunBittiMi(s: SinavIlerlemesi, v: YdsVerisi, bugun: number): boolean {
  return Object.entries(s.b ?? {}).some(([no, gun]) => gun === bugun && flowerTamamMi(s, v, Number(no)));
}

/**
 * YDS Flower'ının adımları: Öğren → Oku → Yaz (konuşma ve dinleme yok). Öğren, puan kaydında
 * dinleme yerini kullanır (cümle görüldü = 2); böylece yeni alan ve kural gerekmez.
 */
export const YDS_ADIMLARI = ["ogren", "reading", "writing"] as const;
export type YdsAdimi = (typeof YDS_ADIMLARI)[number];
const ADIM_PUANI = { ogren: "listening", reading: "reading", writing: "writing" } as const;

/** Yaz adımında zorunlu cümle sayısı; kalanlar isteğe bağlı ("Hepsini yaz"). */
export const YDS_YAZ_ZORUNLU = 3;

/** Bir adımın tamam sayılması için gereken yaprak: Öğren ve Oku'da hepsi, Yaz'da en az 3. */
export const adimEsigi = (a: YdsAdimi, n: number): number => (a === "writing" ? Math.min(YDS_YAZ_ZORUNLU, n) : n);

/** Her adım için: Flower'ın yaprakları o adımdan yeterince geçti mi (Öğren, Oku: hepsi; Yaz: en az 3). */
export function ydsAdimDurumu(p: CicekPuanlari | undefined, anahtar: string, n: number): Record<YdsAdimi, boolean> {
  const { sonuc } = kayitCozCicek(p?.[anahtar], n);
  return Object.fromEntries(
    YDS_ADIMLARI.map((a) => [a, sonuc[ADIM_PUANI[a]].filter((x) => x > 0).length >= adimEsigi(a, n)]),
  ) as Record<YdsAdimi, boolean>;
}

/** Yaz adımında yazılan yaprak sayısı. */
export const yazilanSayisi = (p: CicekPuanlari | undefined, anahtar: string, n: number): number =>
  kayitCozCicek(p?.[anahtar], n).sonuc.writing.filter((x) => x > 0).length;

/** Oku adımında zorlanılan yapraklar (ikinci denemede doğru: okuma puanı 1), yaprak sırasıyla. */
export function okumadaZorlanan(p: CicekPuanlari | undefined, anahtar: string, n: number): number[] {
  const { sonuc } = kayitCozCicek(p?.[anahtar], n);
  return sonuc.reading.flatMap((x, i) => (x === 1 ? [i] : []));
}

/** Tohumlu sözde rastgele sayı üreteci (mulberry32): aynı tohum aynı sırayı verir. */
function tohumlu(tohum: number) {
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
 * Yaz adımının yaprak sırası: önce Oku'da zorlanılanlar, sonra kalanlar Flower no ve gün ile
 * tohumlanmış karışık sırada (sayfa yenilenince aynı kalır). İlk `YDS_YAZ_ZORUNLU` yaprak zorunludur.
 */
export function ydsYazSirasi(
  p: CicekPuanlari | undefined,
  anahtar: string,
  n: number,
  flowerNo: number,
  gun: number,
): number[] {
  const zor = okumadaZorlanan(p, anahtar, n);
  const kalan = Array.from({ length: n }, (_, i) => i).filter((i) => !zor.includes(i));
  const r = tohumlu(flowerNo * 100003 + gun);
  for (let i = kalan.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [kalan[i], kalan[j]] = [kalan[j]!, kalan[i]!];
  }
  return [...zor, ...kalan];
}

/** YDS Flower'ı bitti: 8 yaprağın her biri Öğren ve Oku'dan, en az 3'ü Yaz'dan geçti. */
export const ydsFlowerBittiMi = (p: CicekPuanlari | undefined, anahtar: string, n: number): boolean =>
  Object.values(ydsAdimDurumu(p, anahtar, n)).every(Boolean);
