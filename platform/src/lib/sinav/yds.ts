import { z } from "zod";
import { birlestir } from "@/lib/icerik/yardimci";
import type { Seviye } from "@/lib/icerik/sema";

/*
 * YDS Sınav Bahçesi verisi: 90 sınav Flower'ı (8'er yaprak) ve her Flower için 3 Soru Turu sorusu.
 * Kaynak: icerik/yds/flowers.json, icerik/yds/soru-turu.json. Yalnız YDS Bahçesi açılınca yüklenir.
 */

export const YDS_FLOWER_SAYISI = 90;
export const YDS_YAPRAK_SAYISI = 8;
export const YDS_TUR_SORU_SAYISI = 3;

/**
 * YDS/1 2027 sınav tarihi. Haberlere göre 28 Mart 2027; ÖSYM takviminden doğrulanınca yalnız burayı değiştir.
 */
export const YDS_SINAV_TARIHI = "2027-03-28";

const YaprakSema = z.object({
  kelime: z.string().trim().min(1),
  turkce: z.string().trim().min(1),
  tam: z.string().trim().min(1),
  /** Aynı anlamın başka yapıyla söylenişi (yalnız bazı Flower'larda). */
  alternatif: z.string().trim().min(1).optional(),
  /** Diyalogda karşı tarafın cümlesi (yalnız diyalog Flower'larında). */
  karsi_taraf: z.string().trim().min(1).optional(),
});

const FlowerSema = z.object({
  no: z.number().int().min(1),
  grup: z.string().trim().min(1),
  konu: z.string().trim().min(1),
  kalip: z.string().trim().min(1),
  /** YDS'deki soru türü ve soru numaraları: "Kelime (1-6)". */
  yds_soru_turu: z.string().trim().min(1),
  /** Bu Flower'dan sonra gelen turun adı: "Cloze Turu". */
  soru_turu: z.string().trim().min(1),
  yapraklar: z.array(YaprakSema).length(YDS_YAPRAK_SAYISI),
});

export const SIKLAR = ["A", "B", "C", "D", "E"] as const;
export type Sik = (typeof SIKLAR)[number];

const SoruSema = z.object({
  id: z.number().int().min(1),
  flower: z.number().int().min(1),
  tip: z.string().trim().min(1),
  soru: z.string().trim().min(1),
  siklar: z.object({ A: z.string(), B: z.string(), C: z.string(), D: z.string(), E: z.string() }).strict(),
  dogru: z.enum(SIKLAR),
  aciklama: z.string().trim().min(1),
  /** Çeldirici Avı: her yanlış şık için tek cümlelik "neden yanlış" (doğru şıkta yok). */
  nedenler: z
    .object({
      A: z.string().trim().min(1),
      B: z.string().trim().min(1),
      C: z.string().trim().min(1),
      D: z.string().trim().min(1),
      E: z.string().trim().min(1),
    })
    .partial()
    .strict()
    .optional(),
});

export type YdsFlower = z.infer<typeof FlowerSema>;
export type YdsSoru = z.infer<typeof SoruSema>;
export type YdsVerisi = { flowerlar: YdsFlower[]; sorular: YdsSoru[] };

/** Ham veriyi doğrular: 90 Flower (1–90 sırayla), 8'er yaprak, tam = kalıp + kelime, Flower başına 3 soru. */
export function ydsDogrula(hamFlower: unknown, hamSoru: unknown): YdsVerisi {
  const flowerlar = z.array(FlowerSema).parse(hamFlower);
  const sorular = z.array(SoruSema).parse(hamSoru);
  if (flowerlar.length !== YDS_FLOWER_SAYISI) throw new Error(`YDS: ${flowerlar.length} Flower (90 olmalı)`);
  flowerlar.forEach((f, i) => {
    if (f.no !== i + 1) throw new Error(`YDS: Flower sırası bozuk (${f.no})`);
    for (const y of f.yapraklar)
      if (y.tam !== birlestir(f.kalip, y.kelime)) throw new Error(`YDS: Flower ${f.no} tam cümle tutmuyor: ${y.tam}`);
  });
  if (sorular.length !== YDS_FLOWER_SAYISI * YDS_TUR_SORU_SAYISI)
    throw new Error(`YDS: ${sorular.length} soru (270 olmalı)`);
  if (new Set(sorular.map((s) => s.id)).size !== sorular.length) throw new Error("YDS: soru kimliği tekrar ediyor");
  for (const f of flowerlar)
    if (sorular.filter((s) => s.flower === f.no).length !== YDS_TUR_SORU_SAYISI)
      throw new Error(`YDS: Flower ${f.no} için ${YDS_TUR_SORU_SAYISI} soru yok`);
  for (const s of sorular) {
    if (!s.nedenler) continue;
    if (s.nedenler[s.dogru]) throw new Error(`YDS: soru ${s.id} doğru şıkka "neden yanlış" yazılmış`);
    const eksik = SIKLAR.filter((h) => h !== s.dogru && !s.nedenler![h]);
    if (eksik.length) throw new Error(`YDS: soru ${s.id} şu şıkların açıklaması eksik: ${eksik.join(", ")}`);
  }
  return { flowerlar, sorular };
}

let yukleniyor: Promise<YdsVerisi> | null = null;

/** Veriyi bir kez (tembel) yükler; ana uygulamanın açılışına eklenmez. */
export function ydsYukle(): Promise<YdsVerisi> {
  yukleniyor ??= Promise.all([
    import("../../../icerik/yds/flowers.json"),
    import("../../../icerik/yds/soru-turu.json"),
  ]).then(
    ([f, s]) => ydsDogrula(f.default, s.default),
    (e) => {
      yukleniyor = null;
      throw e;
    },
  );
  return yukleniyor;
}

/**
 * Sınav Flower'larını ders bileşeninin beklediği seviyeye çevirir (Flower no = indeks + 1).
 * Türkçe `ceviri` olur; alternatif söyleyiş ve karşı tarafın cümlesi yaprakta saklanır.
 */
export function ydsSeviyesi(v: Pick<YdsVerisi, "flowerlar">): Seviye {
  return {
    ad: "YDS",
    cef: "B2",
    kaliplar: v.flowerlar.map((f) => ({
      grup: f.grup,
      kalip: f.kalip,
      ogeler: f.yapraklar.map((y) => ({
        kelime: y.kelime,
        ceviri: y.turkce,
        ...(y.alternatif ? { alternatif: y.alternatif } : {}),
        ...(y.karsi_taraf ? { karsi: y.karsi_taraf } : {}),
      })),
    })),
  };
}

const NotSema = z.object({
  no: z.number().int().min(1).max(YDS_FLOWER_SAYISI),
  /** Kalıbın ne işe yaradığı. `*…*` arası İngilizcedir. */
  kural: z.string().trim().min(1),
  /** Formül: "sonuç + be + due to + isim öbeği". */
  yapi: z.string().trim().min(1),
  /** Sık yapılan hatalar ve çeldiriciler. */
  dikkat: z.array(z.string().trim().min(1)).min(1).max(4),
  /** YDS'nin bunu nasıl sorduğu. */
  sinavda: z.string().trim().min(1),
});
export type YdsNotu = z.infer<typeof NotSema>;

/** "Kalıbın kuralı" notlarını doğrular: her Flower en çok bir not, `*` işaretleri eşli. */
export function ydsNotlariDogrula(ham: unknown): Map<number, YdsNotu> {
  const notlar = z.array(NotSema).parse(ham);
  const m = new Map<number, YdsNotu>();
  for (const n of notlar) {
    if (m.has(n.no)) throw new Error(`YDS notu: Flower ${n.no} iki kez`);
    for (const metin of [n.kural, n.yapi, n.sinavda, ...n.dikkat])
      if ((metin.match(/\*/g)?.length ?? 0) % 2) throw new Error(`YDS notu: Flower ${n.no} içinde tek * var`);
    m.set(n.no, n);
  }
  return m;
}

let notlarYukleniyor: Promise<Map<number, YdsNotu>> | null = null;

/** Notları bir kez (tembel) yükler. */
export function ydsNotlariYukle(): Promise<Map<number, YdsNotu>> {
  notlarYukleniyor ??= import("../../../icerik/yds/notlar.json").then(
    (n) => ydsNotlariDogrula(n.default),
    (e) => {
      notlarYukleniyor = null;
      throw e;
    },
  );
  return notlarYukleniyor;
}

/** Not metnini düz / İngilizce parçalara ayırır: "*due to* edattır" → [{en:"due to"}, {tr:" edattır"}]. */
export function notParcalari(metin: string): { metin: string; en: boolean }[] {
  return metin
    .split("*")
    .map((m, i) => ({ metin: m, en: i % 2 === 1 }))
    .filter((p) => p.metin);
}

/** Flower listesinin bölümleri (talimattaki sırayla). */
export const YDS_BOLUMLERI: { ad: string; ilk: number; son: number }[] = [
  { ad: "Kelime", ilk: 1, son: 18 },
  { ad: "Dilbilgisi", ilk: 19, son: 38 },
  { ad: "Cümle tamamlama", ilk: 39, son: 52 },
  { ad: "Çeviri", ilk: 53, son: 62 },
  { ad: "Okuma", ilk: 63, son: 70 },
  { ad: "Diyalog", ilk: 71, son: 78 },
  { ad: "Yakın anlam", ilk: 79, son: 84 },
  { ad: "Paragraf", ilk: 85, son: 88 },
  { ad: "Konu bütünlüğü", ilk: 89, son: 90 },
];

/** YDS soru türleri (Flower'ların `yds_soru_turu` alanından, ilk görülme sırasıyla). */
export function soruTurleri(flowerlar: Pick<YdsFlower, "yds_soru_turu">[]): string[] {
  return [...new Set(flowerlar.map((f) => f.yds_soru_turu))];
}

/** "Kelime (1-6)" → "Kelime" */
export const turAdi = (tur: string): string => tur.replace(/\s*\([^)]*\)\s*$/, "");

/** Sınava kalan gün (bugün dahil değil; sınav geçtiyse 0). Tarihler Türkiye günü olarak sayılır. */
export function kalanGun(bugun: Date, tarih = YDS_SINAV_TARIHI): number {
  const gun = (d: Date) => Math.floor((d.getTime() + 3 * 3600_000) / 86_400_000);
  const sinav = Math.floor(Date.parse(`${tarih}T00:00:00Z`) / 86_400_000);
  return Math.max(0, sinav - gun(bugun));
}

/**
 * Vızı'nın sınav iğnesi: "Kalıbın kuralı"nın ilk DİKKAT maddesi (kalıbın ana tuzağı), tek cümleye
 * indirilmiş. Madde iki cümleyse ve ilk cümle kendi başına yeterince uzunsa (≥ 30 harf) yalnız o alınır.
 */
export function sinavIgnesi(not: Pick<YdsNotu, "dikkat">): string {
  const madde = not.dikkat[0]!;
  const m = madde.match(/^(.+?[.!?])\s+(?=[A-ZÇĞİÖŞÜ*“"(])/);
  const ilk = m?.[1];
  return ilk && ilk.length >= 30 && (ilk.match(/\*/g)?.length ?? 0) % 2 === 0 ? ilk : madde;
}
