import { z } from "zod";
import { cevapDogruMu, normalize } from "@/lib/ogrenme/cevap";
import trAr from "../../../icerik/seviye-testi/tr-ar.json";
import trDe from "../../../icerik/seviye-testi/tr-de.json";
import trEs from "../../../icerik/seviye-testi/tr-es.json";
import trFr from "../../../icerik/seviye-testi/tr-fr.json";
import trIt from "../../../icerik/seviye-testi/tr-it.json";
import trRu from "../../../icerik/seviye-testi/tr-ru.json";
import enTr from "../../../icerik/seviye-testi/en-tr.json";

/**
 * "Ormana gir" seviye belirleme testi: 15 soru, kolaydan zora.
 * Her seviyeden (Tohum → Orman) 3 soru; tam 3 konuşma sorusu (Çiçek, Ağaç ve Orman'ın son sorusu).
 * Bütün cümleler ders içeriğinden (icerik/tr-en.json) alınmıştır; `kaynak` hangi çiçekten geldiğini söyler.
 */
type Ortak = {
  /** 0 Tohum … 4 Orman. */
  seviye: number;
  /** Çiçeğin merkezinde görünen ipucu (kalıbın tamamı ya da başı). */
  kalip: string;
  tr: string;
  /** Cümlenin alındığı çiçek: seviyedeki kalıp ve yaprak (İngilizce test; öbür yapraklar paketten bulunur). */
  kaynak?: { kalip: string; kelime: string };
  /** Öbür dillerin testleri: çiçeğin cevap dışındaki 7 yaprağı ve cevap yaprağı (veriden gelir). */
  yapraklar?: string[];
  gizli?: string;
  /** Doğru tam cümle (kalıp + yaprak; yaprak başta ya da ortada olabilir). */
  cumle?: string;
  /** Rusça/Arapça: Türk harfleriyle okunuş. */
  okunus?: string;
  /** Yanlışta gösterilen kısa açıklama. */
  neden?: string;
};

export type TestSorusu =
  | (Ortak & { tur: "secim"; secenekler: string[]; cevap: number })
  | (Ortak & {
      tur: "yazma" | "konusma";
      /** Kabul edilen cümleler (ilki örnek cevap olarak gösterilir). */
      cevaplar: string[];
      /** Cevapta aynen geçmesi gereken dilbilgisi parçaları: yazım payı bunları esnetmez. */
      anahtar?: string[];
    });

export const TEST_SEVIYELERI = ["Tohum", "Filiz", "Çiçek", "Ağaç", "Orman"];

export const SEVIYE_TESTI: TestSorusu[] = [
  // ---------- Tohum (A1) ----------
  {
    seviye: 0,
    tur: "secim",
    kalip: "I …",
    tr: "Ben bir öğrenciyim.",
    kaynak: { kalip: "I am", kelime: "a student" },
    secenekler: [
      "am a student",
      "is a student",
      "are a student",
      "a student",
      "be a student",
      "am student",
      "have a student",
      "am a students",
    ],
    cevap: 0,
  },
  {
    seviye: 0,
    tur: "secim",
    kalip: "She …",
    tr: "O çikolatayı sever.",
    kaynak: { kalip: "She likes", kelime: "chocolate" },
    secenekler: [
      "like chocolate",
      "likes chocolate",
      "liking chocolate",
      "is like chocolate",
      "to like chocolate",
      "do like chocolate",
      "is liking chocolate",
      "likes to chocolate",
    ],
    cevap: 1,
  },
  {
    seviye: 0,
    tur: "yazma",
    kalip: "I don't have",
    tr: "Arabam yok.",
    kaynak: { kalip: "I don't have", kelime: "a car" },
    cevaplar: ["I don't have a car", "I do not have a car", "I haven't got a car"],
  },
  // ---------- Filiz (A2) ----------
  {
    seviye: 1,
    tur: "secim",
    kalip: "I …",
    tr: "Dün gece uyuyamadım.",
    kaynak: { kalip: "I couldn't", kelime: "sleep last night" },
    secenekler: [
      "can't sleep last night",
      "couldn't sleep last night",
      "couldn't slept last night",
      "didn't could sleep last night",
      "wasn't sleep last night",
      "couldn't to sleep last night",
      "not could sleep last night",
      "won't sleep last night",
    ],
    cevap: 1,
  },
  {
    seviye: 1,
    tur: "secim",
    kalip: "My brother is …",
    tr: "Erkek kardeşim benden büyük.",
    kaynak: { kalip: "My brother is older than", kelime: "me" },
    secenekler: [
      "old than me",
      "more old than me",
      "older then me",
      "older than me",
      "oldest than me",
      "older from me",
      "the older me",
      "as older as me",
    ],
    cevap: 3,
  },
  {
    seviye: 1,
    tur: "yazma",
    kalip: "I used to",
    tr: "Eskiden sigara içerdim.",
    kaynak: { kalip: "I used to", kelime: "smoke" },
    cevaplar: ["I used to smoke"],
    anahtar: ["used to smoke"],
  },
  // ---------- Çiçek (B1) ----------
  {
    seviye: 2,
    tur: "secim",
    kalip: "Have you ever …",
    tr: "Hiç Londra'ya gittin mi?",
    kaynak: { kalip: "Have you ever", kelime: "been to London" },
    secenekler: [
      "went to London",
      "go to London",
      "been to London",
      "gone in London",
      "be to London",
      "going to London",
      "was to London",
      "been London",
    ],
    cevap: 2,
  },
  {
    seviye: 2,
    tur: "yazma",
    kalip: "I have known her",
    tr: "Onu on yıldır tanıyorum.",
    kaynak: { kalip: "I have known her for", kelime: "ten years" },
    cevaplar: ["I have known her for ten years", "I've known her for ten years"],
    anahtar: ["known her for"],
  },
  {
    seviye: 2,
    tur: "konusma",
    kalip: "I wish",
    tr: "Keşke Fransızca konuşabilsem.",
    kaynak: { kalip: "I wish I could", kelime: "speak French" },
    cevaplar: ["I wish I could speak French"],
    anahtar: ["wish i could speak"],
  },
  // ---------- Ağaç (B2) ----------
  {
    seviye: 3,
    tur: "secim",
    kalip: "By this time next year, I will …",
    tr: "Gelecek yıl bu zamana kadar mezun olmuş olacağım.",
    kaynak: { kalip: "By this time next year, I will have", kelime: "graduated" },
    secenekler: [
      "graduate",
      "graduated",
      "be graduate",
      "have graduate",
      "have graduated",
      "had graduated",
      "having graduated",
      "be graduating ago",
    ],
    cevap: 4,
  },
  {
    seviye: 3,
    tur: "yazma",
    kalip: "Looking back now, I really …",
    tr: "Şimdi geriye bakınca seni gerçekten dinlemeliydim.",
    kaynak: { kalip: "Looking back now, I really should have", kelime: "listened to you" },
    cevaplar: ["Looking back now, I really should have listened to you"],
    anahtar: ["should have listened"],
  },
  {
    seviye: 3,
    tur: "konusma",
    kalip: "If I had known about the problem earlier, …",
    tr: "Sorunu daha önce bilseydim seni arardım.",
    kaynak: { kalip: "If I had known about the problem earlier, I would have", kelime: "called you" },
    cevaplar: [
      "If I had known about the problem earlier, I would have called you",
      "If I had known about the problem earlier, I'd have called you",
    ],
    anahtar: ["had known", "have called you"],
  },
  // ---------- Orman (C1) ----------
  {
    seviye: 4,
    tur: "secim",
    kalip: "No sooner had we sat down at the table …",
    tr: "Masaya oturur oturmaz telefon çaldı.",
    kaynak: { kalip: "No sooner had we sat down at the table than", kelime: "the phone rang" },
    secenekler: [
      "when the phone rang",
      "then the phone rang",
      "that the phone rang",
      "than the phone rings",
      "as the phone rang",
      "than the phone rang",
      "than rang the phone",
      "before the phone rang",
    ],
    cevap: 5,
  },
  {
    seviye: 4,
    tur: "yazma",
    kalip: "Under no circumstances …",
    tr: "Hiçbir koşulda şifreni paylaşmamalısın.",
    kaynak: { kalip: "Under no circumstances should you", kelime: "share your password" },
    cevaplar: ["Under no circumstances should you share your password"],
    anahtar: ["circumstances should you share"],
  },
  {
    seviye: 4,
    tur: "konusma",
    kalip: "Had I known …",
    tr: "Bu işin ne kadar zor olacağını bilseydim asla başvurmazdım.",
    kaynak: {
      kalip: "Had I known how difficult this job would be, I would never have",
      kelime: "applied",
    },
    cevaplar: [
      "Had I known how difficult this job would be, I would never have applied",
      "Had I known how difficult this job would be, I'd never have applied",
    ],
    anahtar: ["had i known", "never have applied"],
  },
];

/** Bir seviyeyi geçmek için gereken doğru sayısı (3 sorudan). */
export const GECME_SINIRI = 2;

const icerir = (metin: string, parca: string) => ` ${normalize(metin)} `.includes(` ${normalize(parca)} `);

/**
 * Yazma/konuşma cevabı doğru mu? Küçük yazım hataları kabul edilir, ama `anahtar` parçaları
 * (sınanan dilbilgisi) aynen geçmelidir: "you should" ↔ "should you" gibi farklar affedilmez.
 * Konuşmada tanıyıcının verdiği tüm olası metinler denenir.
 */
export function testCevabiDogruMu(soru: TestSorusu, verilenler: string[], konusma = false): boolean {
  if (soru.tur === "secim") return false;
  // Öbür dillerin testlerinde kalıbı yazmayıp yalnız devamını yazan da doğru sayılır (README kuralı 3).
  const adaylar = soru.gizli
    ? verilenler.flatMap((v) => [v, ...kalipliBicimler(soru.kalip.replace(/\s*…$/, ""), v)])
    : verilenler;
  return adaylar.some(
    (v) =>
      (soru.anahtar ?? []).every((a) => icerir(v, a)) && soru.cevaplar.some((c) => cevapDogruMu(v, c, konusma ? 1 : 0)),
  );
}

/**
 * Seviye seviye sonuç. Bir seviye, 3 sorusundan en az 2'si doğruysa ve bunlardan en az biri
 * yazma ya da konuşma sorusuysa (yani tahminle geçilemez) "kanıtlanmış" sayılır.
 */
export function seviyeSonuclari(
  dogrular: boolean[],
  test: TestSorusu[] = SEVIYE_TESTI,
): { gecti: boolean; dogru: number }[] {
  return TEST_SEVIYELERI.map((_, lv) => {
    const sorular = test.map((s, i) => ({ s, ok: dogrular[i] === true })).filter((x) => x.s.seviye === lv);
    const dogru = sorular.filter((x) => x.ok).length;
    const uretim = sorular.some((x) => x.ok && x.s.tur !== "secim");
    return { gecti: dogru >= GECME_SINIRI && uretim, dogru };
  });
}

/** Tohum'dan başlayarak arka arkaya kanıtlanan seviye sayısı (0–5); ilk kanıtlanamayan seviyede durulur. */
export function kanitlananSeviye(dogrular: boolean[], test: TestSorusu[] = SEVIYE_TESTI): number {
  const s = seviyeSonuclari(dogrular, test);
  const i = s.findIndex((x) => !x.gecti);
  return i < 0 ? s.length : i;
}

/** Testten sonra açılacak en yüksek seviye: kanıtlanan seviyelerin bir üstü (en çok Orman). */
export const testSeviyesi = (dogrular: boolean[], test: TestSorusu[] = SEVIYE_TESTI): number =>
  Math.min(kanitlananSeviye(dogrular, test), 4);

export const TEST_YORUMLARI = [
  "Temelleri birlikte sağlamlaştıralım. Tohum'dan başlıyorsun.",
  "Tohum'u geçtin! Filiz seviyesinde geçmişi anlatmayı ve karşılaştırmayı öğreneceksin.",
  "Tohum ve Filiz senin için tamam. Çiçek seviyesinde deneyimler ve akıcı cümleler seni bekliyor.",
  "Çok iyi! Üç seviyeyi kanıtladın. Ağaç seviyesinde uzun ve karmaşık kalıplara geçiyorsun.",
  "Harika! Dört seviyeyi kanıtladın. Orman seviyesi açıldı.",
];
export const ORMAN_USTASI = "Muhteşem! Beş seviyenin hepsini kanıtladın. Bütün orman senin.";

// ---------- Öbür dillerin testleri (icerik/seviye-testi/, README.md) ----------

const HamSoru = z.object({
  seviye_sira: z.number().int().min(1).max(3),
  seviye: z.enum(["Tohum", "Filiz", "Çiçek", "Ağaç", "Orman"]),
  tur: z.enum(["sec", "yaz", "konus"]),
  merkez: z.string().min(1),
  hedef_tr: z.string().optional(),
  hedef_en: z.string().optional(),
  neden: z.string().optional(),
  secenekler: z.array(z.string()).length(8).optional(),
  dogru_index: z.number().int().min(0).max(7).optional(),
  gizli_yaprak: z.string().optional(),
  yapraklar: z.array(z.string()).optional(),
  kabul: z.array(z.string()).min(1).optional(),
  dogru_cumle: z.string().min(1),
  okunus: z.string().optional(),
});
const HamTest = z.object({ sorular: z.array(HamSoru).length(15) });

/** "..." yazılmış boşluğu "…" yapar; kalıbın sonundaki boşluk ekranda zaten "…" ile gösterilir. */
const bosluk = (s: string) => s.replace(/\s*\.\.\.\s*/g, " … ").trim();

/** Cevap yaprağı kalıbın başına geliyorsa ("İki yıldır" + "burada yaşıyorum") boşluk başa yazılır. */
const kalipYeri = (kalip: string, cumle: string) =>
  kalip.includes("…") || normalize(cumle).startsWith(normalize(kalip)) ? kalip : `… ${kalip}`;

/** Hazır veriyi uygulamanın soru biçimine çevirir; bozuk veri hata atar (test yakalar). */
export function testiCevir(ham: unknown): TestSorusu[] {
  return HamTest.parse(ham).sorular.map((q) => {
    const ortak = {
      seviye: TEST_SEVIYELERI.indexOf(q.seviye),
      kalip: kalipYeri(bosluk(q.merkez), q.dogru_cumle),
      tr: (q.hedef_tr ?? q.hedef_en ?? "").trim(),
      cumle: q.dogru_cumle,
      ...(q.okunus ? { okunus: q.okunus } : {}),
      ...(q.neden ? { neden: q.neden } : {}),
    };
    if (q.tur === "sec") {
      if (!q.secenekler || q.dogru_index === undefined) throw new Error(`Seçenek eksik: ${q.merkez}`);
      return { ...ortak, tur: "secim" as const, secenekler: q.secenekler, cevap: q.dogru_index };
    }
    if (!q.kabul || !q.gizli_yaprak) throw new Error(`Kabul listesi eksik: ${q.merkez}`);
    return {
      ...ortak,
      tur: q.tur === "yaz" ? ("yazma" as const) : ("konusma" as const),
      cevaplar: q.kabul,
      gizli: q.gizli_yaprak,
      yapraklar: (q.yapraklar ?? []).slice(0, 7),
    };
  });
}

/** Kurs (ana dil > hedef dil) başına seviye testi. İngilizce testin soruları yukarıda, öbürleri veriden. */
const TESTLER: Record<string, TestSorusu[]> = {
  "tr>en": SEVIYE_TESTI,
  "tr>es": testiCevir(trEs),
  "tr>fr": testiCevir(trFr),
  "tr>de": testiCevir(trDe),
  "tr>it": testiCevir(trIt),
  "tr>ru": testiCevir(trRu),
  "tr>ar": testiCevir(trAr),
  "en>tr": testiCevir(enTr),
};

/** Kursun seviye testi; yoksa null (o kursta "Ormana gir" gösterilmez). */
export const seviyeTestiSorulari = (kaynakDil: string, hedefDil: string): TestSorusu[] | null =>
  TESTLER[`${kaynakDil}>${hedefDil}`] ?? null;

/**
 * Öğrenci yalnız devamını yazdıysa kalıpla birleştirilmiş hâli: boşluklu kalıpta (…) boşluğa konur,
 * değilse kalıbın sonuna ve (yaprak başta olabilir) başına eklenmiş iki biçim denenir.
 */
export function kalipliBicimler(kalip: string, cevap: string): string[] {
  if (kalip.includes("…")) return [kalip.replace(/\s*…\s*/, ` ${cevap} `).trim()];
  return [`${kalip} ${cevap}`, `${cevap} ${kalip}`];
}
