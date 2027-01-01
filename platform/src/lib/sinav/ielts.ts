import { z } from "zod";
import type { Seviye } from "@/lib/icerik/sema";
import { levenshtein as lev } from "@/lib/ogrenme/cevap";
import { bosluklar } from "./toefl";

/*
 * IELTS Bahçesi (General Training) verisi: Sahne merkezli sınav çalışması. Her Sahne bir okuma (Bölüm 1–3),
 * 3 Flower (8'er yaprak), bir dinleme (Bölüm 1–4), bir görev (yazma Task 1/2 + konuşma Part 1–3), Flower başına
 * 3 Soru Turu sorusu ve bir Sahne Turu içerir. Kaynak: icerik/ielts/sahneler.json, notlar.json, program.json.
 * Yalnız IELTS Bahçesi açılınca yüklenir. Sorular özgündür, "IELTS tarzı soru" diye anılır.
 */

/** IELTS Flower'larının seviye numarası (çiçek anahtarında; yalnız IELTS ilerlemesinde). */
export const IELTS_SEVIYESI = 0;
export const IELTS_SAHNE_SAYISI = 10;
export const IELTS_PROGRAM_SAYISI = 30;
export const IELTS_FLOWER_SAHNE_BASINA = 3;
export const IELTS_YAPRAK_SAYISI = 8;
export const IELTS_SORU_SAYISI = 6;
export const IELTS_SAHNE_TURU_MADDE = 5;

export const IELTS_TONLAR = ["Resmi", "Yarı resmi", "Samimi"] as const;
export type IeltsTon = (typeof IELTS_TONLAR)[number];
export const TFNG = ["TRUE", "FALSE", "NOT GIVEN"] as const;

const metin = z.string().trim().min(1);
const ortak = { soru: metin, aciklama: z.string().optional(), tur_etiketi: z.string().optional() };

const SoruSema = z.discriminatedUnion("tip", [
  z.object({ tip: z.literal("tfng"), ...ortak, secenekler: z.array(z.enum(TFNG)).length(3), dogru: z.enum(TFNG) }),
  z.object({
    tip: z.literal("coktan_secmeli"),
    ...ortak,
    secenekler: z.array(metin).min(3).max(4),
    dogru: z.enum(["A", "B", "C", "D"]),
  }),
  z.object({ tip: z.literal("eslestirme"), ...ortak, secenekler_aciklama: metin, dogru: z.string().regex(/^[A-H]$/) }),
  z.object({
    tip: z.literal("baslik"),
    ...ortak,
    secenekler: z.array(metin).min(2),
    dogru: z.string().regex(/^[ivx]+$/),
  }),
  z.object({
    tip: z.literal("tamamlama"),
    ...ortak,
    kelime_siniri: z.object({ kelime: z.number().int().min(1).max(5), sayi: z.boolean() }),
    kabul: z.array(metin).min(1),
    dogru: metin,
  }),
]);

const YaprakSema = z.object({ kelime: metin, turkce: metin, tam: metin });

const FlowerSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  kalip: metin,
  anlam: metin,
  kaynak: z.string().optional(),
  alternatif: metin,
  yapraklar: z.array(YaprakSema).length(IELTS_YAPRAK_SAYISI),
});

const SoruTuruSema = z.object({
  harf_tamamla: z.object({ metin, cevaplar: z.array(metin).min(1) }),
  cumle_kur: z.object({ soru: metin.optional(), parcalar: z.array(metin).min(2), cevap: metin }),
  cevabi_sec: z.object({
    sesli: z.boolean(),
    soru: metin,
    secenekler: z.array(metin).length(4),
    dogru: z.enum(["A", "B", "C", "D"]),
  }),
});

const SahneSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  tema: metin,
  seviye: metin,
  baslik: metin,
  konu: metin,
  oku: z.object({
    bolum: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    vizi: metin,
    bloklar: z.array(z.object({ baslik: z.string().optional(), metin: z.string().optional() })).min(1),
    kelime_sayisi: z.number().int(),
    sorular: z.array(SoruSema).length(IELTS_SORU_SAYISI),
  }),
  flowers: z.array(FlowerSema).length(IELTS_FLOWER_SAHNE_BASINA),
  dinle: z.object({
    bolum: z.number().int().min(1).max(4),
    aciklama: metin,
    talimat: metin,
    konusmacilar: z.array(metin).min(1),
    metin: z.array(z.object({ konusmaci: metin, satir: metin })).min(1),
    kelime_sayisi: z.number().int(),
    sorular: z.array(SoruSema).length(IELTS_SORU_SAYISI),
    ogretmen_notu: z.string().optional(),
  }),
  gorev: z.object({
    yaz: z.object({
      task: z.union([z.literal(1), z.literal(2)]),
      tur: metin,
      ton: z.enum(IELTS_TONLAR).nullable(),
      gorev: metin,
      maddeler: z.array(metin).min(1),
      ek: z.string(),
      alt_sinir: z.number().int(),
      sure_dk: z.number().int(),
      ipucu: metin,
      model: metin,
      model_kelime: z.number().int(),
    }),
    konus: z.object({
      part1: z.array(metin).length(3),
      part2: z.object({ konu: metin, maddeler: z.array(metin).length(3), son: metin }),
      part3: z.array(metin).length(2),
      ipucu: metin,
    }),
  }),
  soru_turu: z.array(SoruTuruSema).length(IELTS_FLOWER_SAHNE_BASINA),
  sahne_turu: z.object({
    baslik: metin,
    maddeler: z.array(z.object({ soylenen: metin, cevap: metin })).length(IELTS_SAHNE_TURU_MADDE),
  }),
  petek_defteri: z.object({ notlar: z.array(metin) }),
});

const NotSema = z.object({
  no: z.number().int().min(1).max(IELTS_PROGRAM_SAYISI),
  sahne: z.number().int(),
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
  kaliplar: z.array(metin).length(IELTS_FLOWER_SAHNE_BASINA),
});

export type IeltsSoru = z.infer<typeof SoruSema>;
export type IeltsTamamlama = Extract<IeltsSoru, { tip: "tamamlama" }>;
export type IeltsFlower = z.infer<typeof FlowerSema>;
export type IeltsSahne = z.infer<typeof SahneSema>;
export type IeltsNotu = z.infer<typeof NotSema>;
export type IeltsProgram = z.infer<typeof ProgramSema>;
export type IeltsVerisi = { sahneler: IeltsSahne[]; notlar: Map<number, IeltsNotu>; program: IeltsProgram[] };

/** Bir sorunun seçenekleri (düğmeler): her biri { deger (kaydedilen/karşılaştırılan), etiket }. */
export function soruSecenekleri(q: IeltsSoru): { deger: string; etiket: string }[] {
  switch (q.tip) {
    case "tfng":
      return q.secenekler.map((s) => ({ deger: s, etiket: s }));
    case "coktan_secmeli":
      return q.secenekler.map((s, i) => {
        const m = s.match(/^([A-D])\)\s*(.*)$/);
        return { deger: m?.[1] ?? "ABCD"[i]!, etiket: s };
      });
    case "baslik":
      return q.secenekler.map((s) => ({ deger: s.match(/^([ivx]+)\./)?.[1] ?? s, etiket: s }));
    case "eslestirme":
      return eslestirmeHarfleri(q.secenekler_aciklama);
    case "tamamlama":
      return [];
  }
}

/**
 * Eşleştirme açıklamasından harfler ve adlar: "A (Mark), B (Lina) or C (Josh)", "A Library, B Leisure Centre",
 * "A, B ya da C". Etiket "A · Mark" ya da yalnız "A".
 */
export function eslestirmeHarfleri(aciklama: string): { deger: string; etiket: string }[] {
  return aciklama
    .split(/\s*,\s*|\s+(?:or|ya da|veya)\s+/)
    .map((p) => p.trim().match(/^([A-H])\b\s*\(?([^)]*)\)?$/))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => ({ deger: m[1]!, etiket: m[2]?.trim() ? `${m[1]} · ${m[2].trim()}` : m[1]! }));
}

/** Seçmeli soruda doğru değer (tamamlamada `null`). */
export const secmeliDogru = (q: IeltsSoru): string | null => (q.tip === "tamamlama" ? null : q.dogru);

/**
 * Ham veriyi doğrular: 10 Sahne (1–10 sırayla); Sahne başına 3 Flower ve 8 yaprak, aynı `tam` iki kez yok;
 * Oku ve Dinle'de 6'şar soru; seçmeli soruların doğrusu seçeneklerde; Soru Turu 3, Sahne Turu 5; her Flower için
 * tek not; Harf Tamamla boşlukları cevaplarla tutarlı; Task 1'de ton var.
 */
export function ieltsDogrula(hamSahne: unknown, hamNot: unknown, hamProgram: unknown): IeltsVerisi {
  const sahneler = z.object({ sahneler: z.array(SahneSema) }).parse(hamSahne).sahneler;
  const notListesi = z.object({ notlar: z.array(NotSema) }).parse(hamNot).notlar;
  const program = z.object({ program: z.array(ProgramSema) }).parse(hamProgram).program;
  if (sahneler.length !== IELTS_SAHNE_SAYISI) throw new Error(`IELTS: ${sahneler.length} Sahne (10 olmalı)`);
  if (program.length !== IELTS_PROGRAM_SAYISI) throw new Error(`IELTS: programda ${program.length} Sahne`);
  const notlar = new Map<number, IeltsNotu>();
  for (const n of notListesi) {
    if (notlar.has(n.no)) throw new Error(`IELTS notu: Flower ${n.no} iki kez`);
    notlar.set(n.no, n);
  }
  const tamlar = new Set<string>();
  sahneler.forEach((s, i) => {
    const ad = `IELTS Sahne ${s.no}`;
    if (s.no !== i + 1) throw new Error(`IELTS: Sahne sırası bozuk (${s.no})`);
    if (!program[s.no - 1]?.ilk_surum) throw new Error(`${ad}: programda ilk sürümde değil`);
    for (const q of [...s.oku.sorular, ...s.dinle.sorular]) {
      const d = secmeliDogru(q);
      if (d && !soruSecenekleri(q).some((x) => x.deger === d))
        throw new Error(`${ad}: "${q.soru}" doğrusu seçeneklerde yok`);
    }
    s.flowers.forEach((f, j) => {
      if (f.no !== (s.no - 1) * IELTS_FLOWER_SAHNE_BASINA + j + 1) throw new Error(`${ad}: Flower no ${f.no}`);
      if (!notlar.has(f.no)) throw new Error(`${ad}: Flower ${f.no} için not yok`);
      for (const y of f.yapraklar) {
        if (tamlar.has(y.tam)) throw new Error(`${ad}: cümle iki kez: ${y.tam}`);
        tamlar.add(y.tam);
      }
    });
    for (const t of s.soru_turu)
      if (bosluklar(t.harf_tamamla.metin).length !== t.harf_tamamla.cevaplar.length)
        throw new Error(`${ad}: Harf Tamamla boşluk sayısı tutmuyor`);
    if (s.gorev.yaz.task === 1 && !s.gorev.yaz.ton) throw new Error(`${ad}: Task 1'de ton yok`);
  });
  return { sahneler, notlar, program };
}

let yukleniyor: Promise<IeltsVerisi> | null = null;

/** Veriyi bir kez (tembel) yükler; ana uygulamanın açılışına eklenmez. Hatalıysa söz reddedilir. */
export function ieltsYukle(): Promise<IeltsVerisi> {
  yukleniyor ??= Promise.all([
    import("../../../icerik/ielts/sahneler.json"),
    import("../../../icerik/ielts/notlar.json"),
    import("../../../icerik/ielts/program.json"),
  ]).then(
    ([s, n, p]) => ieltsDogrula(s.default, n.default, p.default),
    (e) => {
      yukleniyor = null;
      throw e;
    },
  );
  return yukleniyor;
}

/** Flower'ın Sahnesi. */
export const flowerSahnesi = (flowerNo: number) => Math.ceil(flowerNo / IELTS_FLOWER_SAHNE_BASINA);

/**
 * Flower'ları ders bileşeninin beklediği tek seviyeye çevirir (Flower no = indeks + 1, grup "Sahne N").
 * `tam` hazır cümledir; kalıbın kuralı `not`'ta.
 */
export function ieltsSeviyesi(v: Pick<IeltsVerisi, "sahneler" | "notlar">): Seviye {
  return {
    ad: "IELTS",
    cef: "B1",
    kaliplar: v.sahneler.flatMap((s) =>
      s.flowers.map((f) => {
        const n = v.notlar.get(f.no);
        return {
          grup: `Sahne ${s.no}`,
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

/* ---- Cevap kontrolü (IELTS'e özel) ---- */

const SAYILAR: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
  thirteen: "13",
  fourteen: "14",
  fifteen: "15",
  sixteen: "16",
  seventeen: "17",
  eighteen: "18",
  nineteen: "19",
  twenty: "20",
  thirty: "30",
  forty: "40",
  fifty: "50",
  sixty: "60",
  seventy: "70",
  eighty: "80",
  ninety: "90",
  hundred: "100",
};
/** Sıra sayıları (yazıyla): "nineteenth" = "19th" = "19". */
const SIRA_SAYILARI: Record<string, string> = {
  first: "1",
  second: "2",
  third: "3",
  fourth: "4",
  fifth: "5",
  sixth: "6",
  seventh: "7",
  eighth: "8",
  ninth: "9",
  tenth: "10",
  eleventh: "11",
  twelfth: "12",
  thirteenth: "13",
  fourteenth: "14",
  fifteenth: "15",
  sixteenth: "16",
  seventeenth: "17",
  eighteenth: "18",
  nineteenth: "19",
  twentieth: "20",
  thirtieth: "30",
};
const AYLAR = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

/**
 * IELTS cevabını karşılaştırma biçimine getirir: büyük/küçük harf, baş/son ve art arda boşluk, sondaki nokta,
 * `£`, "pounds" yok sayılır; saatler "6:00am" biçimine (6 am = 6am = 6 a.m. = 6.00 am; 7.30 pm = 7:30 pm);
 * tarihler "22 february" biçimine (February 22, 22nd February, the 22nd of February); yazıyla sayılar ve sıra
 * sayıları rakama (fifteen = 15, nineteenth = 19th = 19; twenty-first = 21); yüzde "35%" biçimine (35 percent,
 * 35 per cent); rakam grupları arasındaki boşluk atılır (telefon numarası).
 */
export function ieltsNorm(ham: string): string {
  let s = ham
    .toLocaleLowerCase("en")
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?,;]+$/, "")
    .replace(/,/g, " ")
    .trim();
  s = s.replace(/£\s*/g, "").replace(/\s*\bpounds?\b/g, "");
  s = s.replace(/\b(a)\.?\s?m\.?(?=\s|$)/g, "am").replace(/\b(p)\.?\s?m\.?(?=\s|$)/g, "pm");
  s = s.replace(/\bper\s?cent\b/g, "%");
  s = s.replace(
    /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)[- ]([a-z]+)\b/g,
    (w, o: string, b: string) => {
      const x = SAYILAR[b] ?? SIRA_SAYILARI[b];
      return x && Number(x) < 10 ? String(Number(SAYILAR[o]) + Number(x)) : w;
    },
  );
  s = s.replace(/\b([a-z]+)\b/g, (w) => SAYILAR[w] ?? SIRA_SAYILARI[w] ?? w);
  s = s.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, "$1").replace(/(\d)\s+%/g, "$1%");
  // Saat: "6 am", "6am", "6.00 am", "6:00am" → "6:00am"
  s = s.replace(/\b(\d{1,2})(?:[.:](\d{2}))?\s?(am|pm)\b/g, (_, h: string, m: string | undefined, a: string) => {
    return `${Number(h)}:${m ?? "00"}${a}`;
  });
  // Tarih: "the 22nd of february", "22nd february", "february 22(nd)" → "22 february"
  const ay = AYLAR.join("|");
  s = s
    .replace(new RegExp(`\\b(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${ay})\\b`, "g"), "$1 $2")
    .replace(new RegExp(`\\b(${ay}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b`, "g"), "$2 $1");
  // Telefon gibi rakam grupları: "07700 900 418" = "07700900418"
  return s
    .replace(/(\d)\s+(?=\d)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Normalleştirilmiş cevabın kelime sayısı; `sayi` açıksa rakamlar sayılmaz (IELTS: "AND/OR A NUMBER"). */
export function ieltsKelimeSayisi(norm: string, sayiSerbest: boolean): number {
  const k = norm.split(" ").filter(Boolean);
  if (!sayiSerbest) return k.length;
  const sayilar = k.filter((w) => /^[\d:.]+(am|pm)?$/.test(w)).length;
  return k.length - Math.min(sayilar, 1);
}

export type TamamlamaSonucu =
  | { durum: "dogru" }
  | { durum: "sinir"; sinir: number }
  | { durum: "neredeyse"; dogrusu: string }
  | { durum: "yanlis"; dogrusu: string };

/**
 * Tamamlama sorusunu denetler. Kelime sınırını aşan cevap anlam doğru olsa da yanlıştır ("sinir"); bir kabul
 * biçimine 1 harf uzaklıktaki cevap (4 harften kısa kelimede değil) yanlıştır ama "neredeyse" diye gösterilir.
 * Soruda boşluğun hemen ardından "am/pm" yazıyorsa cevaptaki am/pm de kabul edilir ("6am" → "6").
 */
export function tamamlamaDenetle(
  q: Pick<IeltsTamamlama, "soru" | "kabul" | "dogru" | "kelime_siniri">,
  girilen: string,
): TamamlamaSonucu {
  const g = ieltsNorm(girilen);
  const kabul = [...new Set([...q.kabul, q.dogru].map(ieltsNorm))];
  const amSonra = /_+\s*(am|pm)\b/i.exec(q.soru)?.[1]?.toLowerCase();
  const adaylar = new Set([g]);
  if (amSonra) adaylar.add(g.replace(new RegExp(`^(\\d{1,2}):00${amSonra}$`), "$1"));
  if (!g) return { durum: "yanlis", dogrusu: q.dogru };
  if (ieltsKelimeSayisi(g, q.kelime_siniri.sayi) > q.kelime_siniri.kelime)
    return { durum: "sinir", sinir: q.kelime_siniri.kelime };
  if ([...adaylar].some((a) => kabul.includes(a))) return { durum: "dogru" };
  const yakin = kabul.find((k) => k.replace(/\s/g, "").length >= 4 && lev(g, k) === 1);
  if (yakin) return { durum: "neredeyse", dogrusu: q.kabul[kabul.indexOf(yakin)] ?? q.dogru };
  return { durum: "yanlis", dogrusu: q.dogru };
}

/** Sahne Turu maddesi: aynı kurallarla (kelime sınırı yok). */
export const sahneTuruDenetle = (cevap: string, girilen: string): TamamlamaSonucu =>
  tamamlamaDenetle({ soru: "", kabul: [cevap], dogru: cevap, kelime_siniri: { kelime: 99, sayi: true } }, girilen);

/**
 * Sahne Turu'nda söylenecek metin: tırnaklar atılır; "H-A-R-R-I-N-G-T-O-N" gibi tireli harfler tek tek okunsun
 * diye ayrı parçalara bölünür (aralarında kısa duraklama).
 */
export function soylenecekParcalar(soylenen: string): string[] {
  const t = (soylenen.match(/["“]([^"”]+)["”]/)?.[1] ?? soylenen).trim();
  if (/^(?:[A-Za-z0-9]-){2,}[A-Za-z0-9]$/.test(t)) return t.split("-");
  return [t];
}

/** Kalıbın baştaki/sondaki "..." işaretleri olmadan metni (vurgu ve kıyas için). */
export const kalipCekirdegi = (k: string) =>
  k
    .replace(/\s*(\.\.\.|…)\s*/g, " ")
    .replace(/[,.]$/, "")
    .trim();

/* ---- Tahmini band (0–9) ---- */

/** Okuma/Dinleme doğru oranından band (Pollangu'nun kaba ölçüsü, resmi çevirme tablosu değildir). */
export function ieltsOranBandi(oran: number): number {
  if (oran < 0.4) return 4;
  if (oran < 0.55) return 5;
  if (oran < 0.7) return 5.5;
  if (oran < 0.85) return 6.5;
  return 7;
}

/** Ton seçicide açılış ve kapanış kalıbı. */
export const TON_KALIBI: Record<IeltsTon, { acilis: string; kapanis: string }> = {
  Resmi: { acilis: "Dear Sir or Madam,", kapanis: "Yours faithfully," },
  "Yarı resmi": { acilis: "Dear Mr Jones,", kapanis: "Yours sincerely," },
  Samimi: { acilis: "Dear Sam,", kapanis: "Best wishes," },
};

/** Ton yanlış seçilince Vızı'nın açıklaması. */
export function tonAciklamasi(dogru: IeltsTon): string {
  if (dogru === "Resmi")
    return "Tanımadığın bir kişiye ya da kuruma yazıyorsun: ton resmi. Adını bilmiyorsan Dear Sir or Madam ile başla, Yours faithfully ile bitir.";
  if (dogru === "Yarı resmi")
    return "Adını bildiğin ama yakın olmadığın birine (müdür, ev sahibi, komşu) yazıyorsun: ton yarı resmi. Dear Mr/Ms … ile başla, Yours sincerely ile bitir.";
  return "Arkadaşına ya da yakın birine yazıyorsun: ton samimi. Dear + ilk ad ile başla, Best wishes ya da Love ile bitir.";
}
