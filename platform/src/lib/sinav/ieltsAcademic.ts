import { z } from "zod";
import type { Seviye } from "@/lib/icerik/sema";
import { bosluklar } from "./toefl";
import { IELTS_PROGRAM_SAYISI, tamamlamaDenetle, type TamamlamaSonucu } from "./ielts";

/*
 * IELTS Bahçesi · Academic verisi: Dosya merkezli sınav çalışması (GT'deki Sahne'nin karşılığı). Her Dosya bir
 * akademik makale (A–F paragrafları, gruplu 7 soru), 3 Flower (8'er yaprak), bir dinleme (Bölüm 3 seminer ya da
 * Bölüm 4 ders, gruplu 6 soru), bir görev (Task 1 grafik ya da Task 2 deneme + konuşma Part 1–3), Flower başına
 * 3 Soru Turu sorusu ve bir Dosya Turu (Grafik Turu ya da Paragraf Turu) içerir.
 * Kaynak: icerik/ielts/ielts-academic-dosyalar.json, -notlar.json, -program.json. Yalnız Academic sekmesi açılınca
 * yüklenir. Sorular özgündür, "IELTS tarzı soru" diye anılır.
 */

export const AKADEMIK_DOSYA_SAYISI = 10;
export const AKADEMIK_FLOWER_DOSYA_BASINA = 3;
export const AKADEMIK_YAPRAK_SAYISI = 8;
export const AKADEMIK_PARAGRAF_SAYISI = 6;
export const AKADEMIK_OKU_SORU = 7;
export const AKADEMIK_DINLE_SORU = 6;
export const AKADEMIK_DOSYA_TURU_MADDE = 5;
export const AKADEMIK_SORU_TURU_UZUNLUK = AKADEMIK_FLOWER_DOSYA_BASINA * 3;

export const AKADEMIK_SORU_TIPLERI = [
  "tfng",
  "yng",
  "coktan_secmeli",
  "baslik",
  "eslestirme_bilgi",
  "eslestirme_ozellik",
  "cumle_sonu",
  "ozet",
  "sema",
  "tamamlama",
  "kisa_cevap",
  "eslestirme",
] as const;
export type AkademikSoruTipi = (typeof AKADEMIK_SORU_TIPLERI)[number];
/** Cevabı yazılan (metin kutusu) türler; öbürleri seçmeli. */
export const YAZILI_TIPLER: readonly AkademikSoruTipi[] = ["ozet", "sema", "tamamlama", "kisa_cevap"];
export const yaziliMi = (tip: AkademikSoruTipi) => YAZILI_TIPLER.includes(tip);

const metin = z.string().trim().min(1);
const KelimeSiniri = z.object({ kelime: z.number().int().min(1).max(5), sayi: z.boolean() });

const SoruSema = z.object({
  no: z.number().int().min(1),
  soru: metin,
  dogru: metin,
  secenekler: z.array(metin).optional(),
  kabul: z.array(metin).optional(),
  aciklama: z.string().optional(),
});

const GrupSema = z.object({
  tip: z.enum(AKADEMIK_SORU_TIPLERI),
  tur_etiketi: metin,
  talimat: metin,
  secenekler: z.array(metin).optional(),
  ornek: z.string().optional(),
  metin: z.string().optional(),
  kelime_siniri: KelimeSiniri.nullish(),
  ogretmen_notu: z.string().optional(),
  sorular: z.array(SoruSema).min(1),
});

const YaprakSema = z.object({ kelime: metin, turkce: metin, tam: metin });
const FlowerSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  kalip: metin,
  anlam: metin,
  kaynak: z.enum(["metin", "yazı", "konuşma"]),
  alternatif: metin,
  yapraklar: z.array(YaprakSema).length(AKADEMIK_YAPRAK_SAYISI),
});

const Seri = z.tuple([metin, z.array(z.number().nullable()).min(1)]);
const GrafikSema = z.discriminatedUnion("tur", [
  z.object({ tur: z.literal("line"), birim: metin, x: z.array(z.number()).min(2), seriler: z.array(Seri).min(1) }),
  z.object({ tur: z.literal("bar"), birim: metin, x: z.array(metin).min(1), seriler: z.array(Seri).min(1) }),
  z.object({
    tur: z.literal("table"),
    birim: metin,
    kolonlar: z.array(metin).min(2),
    satirlar: z.array(z.tuple([metin]).rest(z.number())).min(1),
  }),
  z.object({
    tur: z.literal("pie"),
    birim: metin,
    grafikler: z.array(z.tuple([metin, z.array(z.tuple([metin, z.number()])).min(2)])).min(1),
  }),
  z.object({ tur: z.literal("process"), adimlar: z.array(metin).min(2), ek: z.string().optional() }),
]);

const SoruTuruSema = z.object({
  harf_tamamla: z.object({ metin, cevaplar: z.array(metin).min(1) }),
  cumle_kur: z.object({ soru: metin.optional(), parcalar: z.array(metin).min(2), cevap: metin }),
  cevabi_sec: z.object({
    sesli: z.boolean(),
    soru: metin,
    secenekler: z.array(metin).min(3).max(4),
    dogru: z.enum(["A", "B", "C", "D"]),
  }),
});

const DosyaSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  tema: metin,
  seviye: metin,
  baslik: metin,
  konu: metin,
  oku: z.object({
    baslik: metin,
    vizi: metin,
    paragraflar: z.array(z.object({ harf: z.string().regex(/^[A-H]$/), metin })).length(AKADEMIK_PARAGRAF_SAYISI),
    kelime_sayisi: z.number().int(),
    soru_gruplari: z.array(GrupSema).min(1).max(4),
  }),
  flowers: z.array(FlowerSema).length(AKADEMIK_FLOWER_DOSYA_BASINA),
  dinle: z.object({
    bolum: z.union([z.literal(3), z.literal(4)]),
    aciklama: metin,
    konusmacilar: z.array(metin).min(1),
    metin: z.array(z.object({ konusmaci: metin, satir: metin })).min(1),
    kelime_sayisi: z.number().int(),
    soru_gruplari: z.array(GrupSema).min(1).max(4),
    ogretmen_notu: z.string().optional(),
  }),
  gorev: z.object({
    yaz: z.object({
      task: z.union([z.literal(1), z.literal(2)]),
      tur: metin,
      gorev: metin,
      alt_sinir: z.number().int(),
      sure_dk: z.number().int(),
      ipucu: metin,
      model: z.array(metin).min(1),
      model_kelime: z.number().int(),
      grafik: GrafikSema.optional(),
    }),
    konus: z.object({
      part1: z.array(metin).length(3),
      part2: z.object({ konu: metin, maddeler: z.array(metin).length(3), son: metin }),
      part3: z.array(metin).length(2),
      ipucu: metin,
      model: metin,
    }),
  }),
  soru_turu: z.array(SoruTuruSema).length(AKADEMIK_FLOWER_DOSYA_BASINA),
  dosya_turu: z.object({
    ad: z.enum(["Grafik Turu", "Paragraf Turu"]),
    talimat: metin,
    maddeler: z
      .array(z.object({ cumle: metin, cevap: metin, aciklama: z.string().optional() }))
      .length(AKADEMIK_DOSYA_TURU_MADDE),
  }),
  petek_defteri: z.object({ kelimeler: z.array(metin).min(1), dil: z.array(metin) }),
});

const NotSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  petek_id: z.string().regex(/^ia-f\d{2}$/),
  dosya: z.number().int(),
  kalip: metin,
  anlam: metin,
  kural: metin,
  alternatif: metin,
});

const ProgramSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  tema: metin,
  baslik: metin,
  konu: metin,
  seviye: metin,
  ilk_surum: z.boolean(),
  yaz_tur: metin,
  yaz: metin,
  kaliplar: z.array(metin).length(AKADEMIK_FLOWER_DOSYA_BASINA),
});

export type AkademikSoru = z.infer<typeof SoruSema>;
export type AkademikGrup = z.infer<typeof GrupSema>;
export type AkademikFlower = z.infer<typeof FlowerSema>;
export type AkademikGrafik = z.infer<typeof GrafikSema>;
export type AkademikDosya = z.infer<typeof DosyaSema>;
export type AkademikNotu = z.infer<typeof NotSema>;
export type AkademikProgram = z.infer<typeof ProgramSema>;
export type AkademikVerisi = {
  dosyalar: AkademikDosya[];
  notlar: Map<number, AkademikNotu>;
  program: AkademikProgram[];
};

/** Seçenek: `deger` kaydedilen/karşılaştırılan ("A", "ii", "TRUE"), `etiket` düğmede görünen. */
export type Secenek = { deger: string; etiket: string };

/** "A) cheap", "A. doctors", "ii. The hidden costs", "M (Maya)", "TRUE", "A" → değer ve etiket. */
export function secenekCoz(s: string): Secenek {
  const ad = s.match(/^([A-Z])\s+\(([^)]+)\)$/);
  if (ad) return { deger: ad[1]!, etiket: `${ad[1]} · ${ad[2]}` };
  const m = s.match(/^([A-Z]|[ivx]+)[.)]\s+(.*)$/);
  if (m) return { deger: m[1]!, etiket: s };
  return { deger: s, etiket: s };
}

/** Sorunun seçenekleri (seçmeli türlerde; yazılı türlerde boş). */
export function soruSecenekleri(g: AkademikGrup, q: AkademikSoru): Secenek[] {
  if (yaziliMi(g.tip)) return [];
  return (q.secenekler ?? g.secenekler ?? []).map(secenekCoz);
}

/** Yazılı sorunun kelime sınırı (doğrulanmış veride hep var). */
const sinir = (g: AkademikGrup) => g.kelime_siniri ?? { kelime: 3, sayi: true };

export type AkademikDegerlendirme = { dogru: boolean; tamamlama?: TamamlamaSonucu };

/** Cevabı denetler: yazılı türlerde GT'nin kuralları (`tamamlamaDenetle`: kelime sınırı, neredeyse), seçmelide eşitlik. */
export function akademikDenetle(g: AkademikGrup, q: AkademikSoru, cevap: string): AkademikDegerlendirme {
  if (yaziliMi(g.tip)) {
    const t = tamamlamaDenetle(
      { soru: q.soru, kabul: q.kabul ?? [q.dogru], dogru: q.dogru, kelime_siniri: sinir(g) },
      cevap,
    );
    return { dogru: t.durum === "dogru", tamamlama: t };
  }
  return { dogru: cevap === q.dogru };
}

/** Grubun sorularının düz listesi (Oku 7, Dinle 6; `no` sırasıyla). */
export const gruptakiSorular = (gruplar: AkademikGrup[]) => gruplar.flatMap((g) => g.sorular.map((q) => ({ g, q })));

/** Paragraf Turu seçenekleri: talimattaki iki noktadan sonraki virgüllü liste ("Giriş, Neden, …"). */
export function paragrafSecenekleri(talimat: string): string[] {
  const liste = talimat.split(":").slice(1).join(":");
  return liste
    .split(",")
    .map((x) => x.trim().replace(/\.$/, ""))
    .filter(Boolean);
}

/** Grafik Turu ya da Paragraf Turu seçenekleri. */
export const dosyaTuruSecenekleri = (d: AkademikDosya): string[] =>
  d.dosya_turu.ad === "Grafik Turu" ? ["Doğru", "Yanlış"] : paragrafSecenekleri(d.dosya_turu.talimat);

/** Kalıbın kuralı "Task 1'de kullanılmaz" diyor mu (Task 1 ekranında ipucu olarak önerilmez). */
export const task1deKullanilmaz = (kural: string) => /Task 1['’]de kullanılmaz/i.test(kural);

/* ---- Doğrulama ve yükleme ---- */

/**
 * Ham veriyi doğrular: 10 Dosya (1–10 sırayla, programda ilk sürümde); Dosya başına 6 paragraf, 3 Flower, 8 yaprak
 * ve aynı `tam` iki kez yok; Oku'da 7, Dinle'de 6 soru (no 1'den sıralı); seçmeli soruların doğrusu seçeneklerde;
 * yazılı sorularda kelime sınırı ve kabul listesi; Task 1'de grafik; Soru Turu 3, Dosya Turu 5 ve cevapları
 * seçeneklerde; her Flower için tek not; Harf Tamamla boşlukları cevaplarla tutarlı.
 */
export function akademikDogrula(hamDosya: unknown, hamNot: unknown, hamProgram: unknown): AkademikVerisi {
  const dosyalar = z.object({ dosyalar: z.array(DosyaSema) }).parse(hamDosya).dosyalar;
  const notListesi = z.object({ notlar: z.array(NotSema) }).parse(hamNot).notlar;
  const program = z.object({ program: z.array(ProgramSema) }).parse(hamProgram).program;
  if (dosyalar.length !== AKADEMIK_DOSYA_SAYISI) throw new Error(`Academic: ${dosyalar.length} Dosya (10 olmalı)`);
  if (program.length !== IELTS_PROGRAM_SAYISI) throw new Error(`Academic: programda ${program.length} Dosya`);
  const notlar = new Map<number, AkademikNotu>();
  for (const n of notListesi) {
    if (notlar.has(n.no)) throw new Error(`Academic notu: Flower ${n.no} iki kez`);
    notlar.set(n.no, n);
  }
  const tamlar = new Set<string>();
  dosyalar.forEach((d, i) => {
    const ad = `Academic Dosya ${d.no}`;
    if (d.no !== i + 1) throw new Error(`Academic: Dosya sırası bozuk (${d.no})`);
    if (!program[d.no - 1]?.ilk_surum) throw new Error(`${ad}: programda ilk sürümde değil`);
    for (const [bolum, gruplar, n] of [
      ["Oku", d.oku.soru_gruplari, AKADEMIK_OKU_SORU],
      ["Dinle", d.dinle.soru_gruplari, AKADEMIK_DINLE_SORU],
    ] as const) {
      const liste = gruptakiSorular(gruplar);
      if (liste.length !== n) throw new Error(`${ad}: ${bolum}'da ${liste.length} soru (${n} olmalı)`);
      liste.forEach(({ g, q }, j) => {
        if (q.no !== j + 1) throw new Error(`${ad}: ${bolum} soru sırası bozuk (${q.no})`);
        if (yaziliMi(g.tip)) {
          if (!g.kelime_siniri) throw new Error(`${ad}: ${bolum} ${q.no} kelime sınırı yok`);
          if (!q.kabul?.length) throw new Error(`${ad}: ${bolum} ${q.no} kabul listesi yok`);
        } else {
          const s = soruSecenekleri(g, q);
          if (!s.some((x) => x.deger === q.dogru)) throw new Error(`${ad}: ${bolum} ${q.no} doğrusu seçeneklerde yok`);
        }
      });
    }
    d.flowers.forEach((f, j) => {
      if (f.no !== (d.no - 1) * AKADEMIK_FLOWER_DOSYA_BASINA + j + 1) throw new Error(`${ad}: Flower no ${f.no}`);
      if (!notlar.has(f.no)) throw new Error(`${ad}: Flower ${f.no} için not yok`);
      for (const y of f.yapraklar) {
        if (tamlar.has(y.tam)) throw new Error(`${ad}: cümle iki kez: ${y.tam}`);
        tamlar.add(y.tam);
      }
    });
    for (const t of d.soru_turu) {
      if (bosluklar(t.harf_tamamla.metin).length !== t.harf_tamamla.cevaplar.length)
        throw new Error(`${ad}: Harf Tamamla boşluk sayısı tutmuyor`);
      if ("ABCD".indexOf(t.cevabi_sec.dogru) >= t.cevabi_sec.secenekler.length)
        throw new Error(`${ad}: Cevabı Seç doğrusu seçeneklerde yok`);
    }
    const y = d.gorev.yaz;
    if (y.task === 1 && !y.grafik) throw new Error(`${ad}: Task 1'de grafik yok`);
    if ((y.task === 1) !== (d.dosya_turu.ad === "Grafik Turu")) throw new Error(`${ad}: Dosya Turu görevle uyuşmuyor`);
    const secenekler = dosyaTuruSecenekleri(d);
    for (const m of d.dosya_turu.maddeler)
      if (!secenekler.includes(m.cevap)) throw new Error(`${ad}: Dosya Turu cevabı seçeneklerde yok (${m.cevap})`);
  });
  return { dosyalar, notlar, program };
}

let yukleniyor: Promise<AkademikVerisi> | null = null;

/** Academic verisini bir kez (tembel) yükler; GT'den ayrı dosyalar. Hatalıysa söz reddedilir. */
export function akademikYukle(): Promise<AkademikVerisi> {
  yukleniyor ??= Promise.all([
    import("../../../icerik/ielts/ielts-academic-dosyalar.json"),
    import("../../../icerik/ielts/ielts-academic-notlar.json"),
    import("../../../icerik/ielts/ielts-academic-program.json"),
  ]).then(
    ([d, n, p]) => akademikDogrula(d.default, n.default, p.default),
    (e) => {
      yukleniyor = null;
      throw e;
    },
  );
  return yukleniyor;
}

/** Flower'ın Dosyası. */
export const flowerDosyasi = (flowerNo: number) => Math.ceil(flowerNo / AKADEMIK_FLOWER_DOSYA_BASINA);

/** Flower'ları ders bileşeninin beklediği tek seviyeye çevirir (Flower no = indeks + 1, grup "Dosya N"). */
export function akademikSeviyesi(v: Pick<AkademikVerisi, "dosyalar" | "notlar">): Seviye {
  return {
    ad: "IELTS Academic",
    cef: "B2",
    kaliplar: v.dosyalar.flatMap((d) =>
      d.flowers.map((f) => {
        const n = v.notlar.get(f.no);
        return {
          grup: `Dosya ${d.no}`,
          kalip: f.kalip,
          ...(n ? { not: n.kural } : {}),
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

/** Task 1 türünün kısa etiketi ("Task 1 · çizgi grafik", "Task 2 · deneme"). */
export const yazEtiketi = (d: AkademikDosya) =>
  d.gorev.yaz.task === 1 ? `Task 1 · ${d.gorev.yaz.tur.toLocaleLowerCase("tr")}` : "Task 2 · deneme";

/* ---- Task 1 rakam kontrolü (cihazda, yapay zekâ olmadan) ---- */

const YAKLASIK =
  /\b(about|around|approximately|roughly|nearly|almost|just (?:over|under)|over|under|some|close to)\s*$/i;
const TOLERANS = 0.05;

/** Grafikteki değerler ve aynı serideki değer farkları (ör. "rose by 190,000"); yıllar sayılmaz. */
function grafikSayilari(g: AkademikGrafik): number[] {
  const diziler: number[][] = [];
  if (g.tur === "line" || g.tur === "bar")
    for (const [, d] of g.seriler) diziler.push(d.filter((x): x is number => x !== null));
  if (g.tur === "table") {
    for (const [, ...d] of g.satirlar) diziler.push(d);
    g.kolonlar.slice(1).forEach((_, j) => diziler.push(g.satirlar.map((r) => r[j + 1] as number)));
  }
  if (g.tur === "pie") {
    for (const [, dilimler] of g.grafikler) diziler.push(dilimler.map(([, y]) => y));
    const adlar = [...new Set(g.grafikler.flatMap(([, d]) => d.map(([a]) => a)))];
    for (const a of adlar) diziler.push(g.grafikler.flatMap(([, d]) => d.filter(([x]) => x === a).map(([, y]) => y)));
  }
  const s = new Set<number>();
  for (const d of diziler) {
    d.forEach((x, i) => {
      s.add(x);
      d.slice(i + 1).forEach((y) => s.add(Math.abs(x - y)));
    });
  }
  return [...s];
}

/** Grafikteki yıllar (eksen, tablo sütunları, pasta başlıkları): sayı sayılmaz. */
function grafikYillari(g: AkademikGrafik): Set<number> {
  const y = new Set<number>();
  const ekle = (x: string | number) => {
    const n = Number(x);
    if (Number.isInteger(n) && n >= 1900 && n <= 2100) y.add(n);
  };
  if (g.tur === "line") g.x.forEach(ekle);
  if (g.tur === "table") g.kolonlar.forEach(ekle);
  if (g.tur === "pie") g.grafikler.forEach(([b]) => ekle(b));
  return y;
}

/**
 * Öğrencinin Task 1 metnindeki, grafikte olmayan sayılar (yumuşak uyarı için). Birim "bin" ise 120, 120,000 ve
 * 120 000 aynıdır; yüzdede % ve percent aynı; yaklaşık ifadeler (about, around, just over, nearly…) ±%5 tolerans
 * alır; yıllar, katlar ("2.5 times") ve 1900–2100 arası tam sayılar sayılmaz. Süreç grafiğinde kontrol yok.
 */
export function grafikteOlmayanSayilar(metin: string, g: AkademikGrafik | undefined): string[] {
  if (!g || g.tur === "process") return [];
  const degerler = grafikSayilari(g);
  const yillar = grafikYillari(g);
  const bin = "birim" in g && /\bbin\b/i.test(g.birim);
  const yok: string[] = [];
  const re =
    /(?<![\d.,])(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)(?![\d])(\s*(?:%|per\s?cent\b))?(\s*(?:times|fold)\b)?/gi;
  for (const m of metin.matchAll(re)) {
    if (m[3]) continue;
    const ham = m[1]!;
    let n = Number(ham.replace(/[,\s]/g, ""));
    if (!Number.isFinite(n)) continue;
    if (Number.isInteger(n) && (yillar.has(n) || (n >= 1900 && n <= 2100 && !m[2]))) continue;
    if (bin && n >= 1000 && !m[2]) n /= 1000;
    const yaklasik = YAKLASIK.test(metin.slice(Math.max(0, m.index! - 20), m.index!));
    const uyar = !degerler.some((d) => (yaklasik ? Math.abs(d - n) <= Math.max(d, n) * TOLERANS : d === n));
    if (uyar && !yok.includes(ham.trim())) yok.push(ham.trim());
  }
  return yok;
}
