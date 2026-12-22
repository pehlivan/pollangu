import { z } from "zod";
import type { Seviye } from "@/lib/icerik/sema";
import { normalize } from "@/lib/ogrenme/cevap";

/*
 * TOEFL Bahçesi verisi: Parça merkezli sınav çalışması. Her Parça bir okuma metni, 3 Flower (8'er yaprak),
 * bir dinleme, bir görev (konuşma + yazma), Flower başına 3 Soru Turu sorusu ve bir Parça Turu içerir.
 * Kaynak: icerik/toefl/parcalar.json, notlar.json, program.json. Yalnız TOEFL Bahçesi açılınca yüklenir.
 * Sorular özgündür, "TOEFL tarzı soru" diye anılır.
 */

export const TOEFL_PARCA_SAYISI = 10;
export const TOEFL_PROGRAM_SAYISI = 30;
export const TOEFL_FLOWER_PARCA_BASINA = 3;
export const TOEFL_YAPRAK_SAYISI = 8;
export const TOEFL_KONUS_SORU = 4;
export const TOEFL_PARCA_TURU_KUTU = 10;

export const TOEFL_SIKLAR = ["A", "B", "C", "D"] as const;
export type ToeflSik = (typeof TOEFL_SIKLAR)[number];

const metin = z.string().trim().min(1);

const SoruSema = z.object({
  tip: metin,
  soru: metin,
  secenekler: z.array(metin).length(4),
  dogru: z.enum(TOEFL_SIKLAR),
});

const YaprakSema = z.object({ kelime: metin, turkce: metin, tam: metin });

const FlowerSema = z.object({
  no: z.number().int().min(1).max(TOEFL_PROGRAM_SAYISI),
  kalip: metin,
  anlam: metin,
  kural: metin,
  alternatif: metin,
  yapraklar: z.array(YaprakSema).length(TOEFL_YAPRAK_SAYISI),
});

const YazSema = z.discriminatedUnion("tur", [
  z.object({ tur: z.literal("Akademik tartışma"), profesor: metin, ogrenci1: metin, ogrenci2: metin, model: metin }),
  z.object({ tur: z.literal("E-posta"), durum: metin, maddeler: z.array(metin).length(3), model: metin }),
]);

const SoruTuruSema = z.object({
  /** Parça içindeki Flower sırası (1–3). */
  flower: z.number().int().min(1).max(TOEFL_FLOWER_PARCA_BASINA),
  harf_tamamla: z.object({ metin, cevaplar: z.array(metin).min(1) }),
  cumle_kur: z.object({ soru: metin, parcalar: z.array(metin).min(2), cevap: metin }),
  cevabi_sec: z.object({ sesli_soru: metin, secenekler: z.array(metin).length(4), dogru: z.enum(TOEFL_SIKLAR) }),
});

const ParcaSema = z.object({
  no: z.number().int().min(1).max(TOEFL_PROGRAM_SAYISI),
  tur: z.enum(["Akademik", "Kampüs"]),
  seviye: metin,
  baslik: metin,
  konu: metin,
  alan: metin,
  oku: z.object({
    tur: metin,
    metin: z.array(metin).min(1),
    kelime_sayisi: z.number().int(),
    sorular: z.array(SoruSema),
  }),
  flowers: z.array(FlowerSema).length(TOEFL_FLOWER_PARCA_BASINA),
  dinle: z.object({
    tur: metin,
    konusmaci: metin,
    metin: z.array(metin).min(1),
    kelime_sayisi: z.number().int(),
    sorular: z.array(SoruSema),
  }),
  gorev: z.object({ konus: z.array(metin).length(TOEFL_KONUS_SORU), yaz: YazSema, model_kelime: z.number().int() }),
  soru_turu: z.array(SoruTuruSema).length(TOEFL_FLOWER_PARCA_BASINA),
  parca_turu: z.object({ acik_cumle: metin, metin, cevaplar: z.array(metin).length(TOEFL_PARCA_TURU_KUTU) }),
  petek_defteri: z.object({ kelimeler: z.array(metin), kalip_notlari: z.array(metin) }),
});

const NotSema = z.object({
  no: z.number().int().min(1).max(TOEFL_PROGRAM_SAYISI),
  kalip: metin,
  kural: metin,
  yapi: metin,
  dikkat: z.array(metin).min(1).max(4),
  sinavda: metin,
});

const ProgramSema = z.object({
  no: z.number().int().min(1).max(TOEFL_PROGRAM_SAYISI),
  tur: z.enum(["Akademik", "Kampüs"]),
  seviye: metin,
  baslik: metin,
  konu: metin,
  alan: metin,
  kaliplar: z.array(metin).length(TOEFL_FLOWER_PARCA_BASINA),
  ilk_surumde: z.boolean(),
});

export type ToeflSoru = z.infer<typeof SoruSema>;
export type ToeflFlower = z.infer<typeof FlowerSema>;
export type ToeflParca = z.infer<typeof ParcaSema>;
export type ToeflNotu = z.infer<typeof NotSema>;
export type ToeflProgram = z.infer<typeof ProgramSema>;
export type ToeflSoruTuru = z.infer<typeof SoruTuruSema>;
export type ToeflVerisi = { parcalar: ToeflParca[]; notlar: Map<number, ToeflNotu>; program: ToeflProgram[] };

/** Oku / Dinle soru sayısı: akademikte 5 / 4, kampüste 3 / 3. */
export const okuSoruSayisi = (tur: ToeflParca["tur"]) => (tur === "Akademik" ? 5 : 3);
export const dinleSoruSayisi = (tur: ToeflParca["tur"]) => (tur === "Akademik" ? 4 : 3);

/** `_` grupları: "pro____" → [{ on: "pro", bos: 4 }]. Harf Tamamla ve Parça Turu kutuları bununla kurulur. */
export function bosluklar(m: string): { bas: number; son: number; on: string; bos: number }[] {
  return [...m.matchAll(/([A-Za-z'’]*)(_+)/g)].map((x) => ({
    bas: x.index!,
    son: x.index! + x[0].length,
    on: x[1]!,
    bos: x[2]!.length,
  }));
}

const cift = (s: string) => (s.match(/\*/g)?.length ?? 0) % 2 === 0;

/**
 * Ham veriyi doğrular. Kurallar: 10 Parça (1–10 sırayla), Parça başına 3 Flower ve 8 yaprak, aynı `tam`
 * iki kez yok; Oku sorusu akademikte 5, kampüste 3; Dinle 4 / 3; her soruda 4 şık; Soru Turu Flower başına
 * bir; Parça Turu 10 kutu; her Flower için tek not; Harf Tamamla boşlukları cevaplarla tutarlı.
 */
export function toeflDogrula(hamParca: unknown, hamNot: unknown, hamProgram: unknown): ToeflVerisi {
  const parcalar = z.object({ parcalar: z.array(ParcaSema) }).parse(hamParca).parcalar;
  const notListesi = z.object({ notlar: z.array(NotSema) }).parse(hamNot).notlar;
  const program = z.object({ parcalar: z.array(ProgramSema) }).parse(hamProgram).parcalar;
  if (parcalar.length !== TOEFL_PARCA_SAYISI) throw new Error(`TOEFL: ${parcalar.length} Parça (10 olmalı)`);
  if (program.length !== TOEFL_PROGRAM_SAYISI) throw new Error(`TOEFL: programda ${program.length} Parça (30 olmalı)`);
  const notlar = new Map<number, ToeflNotu>();
  for (const n of notListesi) {
    if (notlar.has(n.no)) throw new Error(`TOEFL notu: Flower ${n.no} iki kez`);
    for (const m of [n.kural, n.yapi, n.sinavda, ...n.dikkat])
      if (!cift(m)) throw new Error(`TOEFL notu: Flower ${n.no} içinde tek * var`);
    notlar.set(n.no, n);
  }
  const tamlar = new Set<string>();
  parcalar.forEach((p, i) => {
    const ad = `TOEFL Parça ${p.no}`;
    if (p.no !== i + 1) throw new Error(`TOEFL: Parça sırası bozuk (${p.no})`);
    if (p.oku.sorular.length !== okuSoruSayisi(p.tur))
      throw new Error(`${ad}: Oku soru sayısı ${p.oku.sorular.length}`);
    if (p.dinle.sorular.length !== dinleSoruSayisi(p.tur))
      throw new Error(`${ad}: Dinle soru sayısı ${p.dinle.sorular.length}`);
    const pr = program[p.no - 1];
    if (!pr?.ilk_surumde) throw new Error(`${ad}: programda ilk sürümde değil`);
    p.flowers.forEach((f, j) => {
      if (f.no !== (p.no - 1) * TOEFL_FLOWER_PARCA_BASINA + j + 1) throw new Error(`${ad}: Flower no ${f.no}`);
      if (!notlar.has(f.no)) throw new Error(`${ad}: Flower ${f.no} için not yok`);
      if (pr.kaliplar[j] !== f.kalip) throw new Error(`${ad}: Flower ${f.no} kalıbı programla tutmuyor`);
      for (const y of f.yapraklar) {
        if (tamlar.has(y.tam)) throw new Error(`${ad}: cümle iki kez: ${y.tam}`);
        tamlar.add(y.tam);
      }
    });
    p.soru_turu.forEach((s, j) => {
      if (s.flower !== j + 1) throw new Error(`${ad}: Soru Turu ${j + 1} Flower'ı tutmuyor`);
      if (bosluklar(s.harf_tamamla.metin).length !== s.harf_tamamla.cevaplar.length)
        throw new Error(`${ad}: Harf Tamamla boşluk sayısı tutmuyor`);
    });
    if (bosluklar(p.parca_turu.metin).length !== TOEFL_PARCA_TURU_KUTU)
      throw new Error(`${ad}: Parça Turu boşluk sayısı tutmuyor`);
  });
  return { parcalar, notlar, program };
}

let yukleniyor: Promise<ToeflVerisi> | null = null;

/** Veriyi bir kez (tembel) yükler; ana uygulamanın açılışına eklenmez. Hatalıysa söz reddedilir. */
export function toeflYukle(): Promise<ToeflVerisi> {
  yukleniyor ??= Promise.all([
    import("../../../icerik/toefl/parcalar.json"),
    import("../../../icerik/toefl/notlar.json"),
    import("../../../icerik/toefl/program.json"),
  ]).then(
    ([p, n, r]) => toeflDogrula(p.default, n.default, r.default),
    (e) => {
      yukleniyor = null;
      throw e;
    },
  );
  return yukleniyor;
}

/** Bütün Flower'lar Parça sırasıyla (Flower no = indeks + 1). */
export const toeflFlowerlari = (v: Pick<ToeflVerisi, "parcalar">): ToeflFlower[] =>
  v.parcalar.flatMap((p) => p.flowers);

/** Flower'ın Parça'sı. */
export const flowerParcasi = (flowerNo: number) => Math.ceil(flowerNo / TOEFL_FLOWER_PARCA_BASINA);

/** "Kalıbın kuralı" kartının düz metni (`*…*` İngilizce işaretleri korunur). */
export const notMetni = (n: ToeflNotu): string => [n.kural, ...n.dikkat, n.sinavda].join(" ");

/**
 * Flower'ları ders bileşeninin beklediği tek seviyeye çevirir (Flower no = indeks + 1, grup "Parça N").
 * Türkçe `ceviri` olur; `tam` hazır cümledir (kalıp + kelime yeniden kurulmaz); kalıbın kuralı `not`'ta.
 */
export function toeflSeviyesi(v: Pick<ToeflVerisi, "parcalar" | "notlar">): Seviye {
  return {
    ad: "TOEFL",
    cef: "B1",
    kaliplar: v.parcalar.flatMap((p) =>
      p.flowers.map((f) => {
        const n = v.notlar.get(f.no);
        return {
          grup: `Parça ${p.no}`,
          kalip: f.kalip,
          ...(n ? { not: notMetni(n) } : {}),
          ogeler: f.yapraklar.map((y, i) => ({
            kelime: y.kelime,
            ceviri: y.turkce,
            tam: y.tam,
            ...(i === 0 ? { alternatif: f.alternatif } : {}),
          })),
        };
      }),
    ),
  };
}

/** Konuşma metnini satırlara ayırır: "Student: Hi" → { kim: "Student", metin: "Hi" }; satırda ad yoksa kim boş. */
export function konusmaSatirlari(satirlar: string[]): { kim: string; metin: string }[] {
  return satirlar.map((s) => {
    const m = s.match(/^([A-Z][A-Za-z .]{1,24}):\s+(.+)$/);
    return m ? { kim: m[1]!, metin: m[2]! } : { kim: "", metin: s };
  });
}

/** Metinde kalıpları bulur (büyük/küçük harf duyarsız): vurgulama için parçalar. */
export function kalipVurgula(m: string, kaliplar: string[]): { metin: string; kalip: boolean }[] {
  const temiz = kaliplar.map((k) => k.replace(/[,.]$/, "").trim()).filter(Boolean);
  if (!temiz.length) return [{ metin: m, kalip: false }];
  const re = new RegExp(`(${temiz.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return m
    .split(re)
    .filter((x) => x !== "")
    .map((x) => ({ metin: x, kalip: temiz.some((k) => k.toLowerCase() === x.toLowerCase()) }));
}

/** Kelime sayısı (yazma görevi sayacı). */
export const kelimeSayisi = (m: string) => m.trim().split(/\s+/).filter(Boolean).length;

/** Harf Tamamla / Parça Turu kutusu doğru mu: baş harfler + yazılan, büyük/küçük harf ve noktalama yok sayılır. */
export const harfDogruMu = (on: string, girilen: string, cevap: string): boolean =>
  normalize(on + girilen.trim()) === normalize(cevap);

/** Cümle Kur: sıralanan parçalar cevapla aynı mı (noktalama ve büyük/küçük harf yok sayılır). */
export const cumleDogruMu = (parcalar: string[], cevap: string): boolean =>
  normalize(parcalar.join(" ")) === normalize(cevap);

/** Metni cümlelere böler (Dinle oynatıcısı cümle cümle okur; duraklatınca kaldığı cümleden sürer). */
export const cumlelereBol = (m: string): string[] =>
  m
    .split(/(?<!\b(?:Dr|Mr|Mrs|Ms|Prof)\.)(?<=[.!?])\s+(?=[A-Z"“'])/)
    .map((x) => x.trim())
    .filter(Boolean);
