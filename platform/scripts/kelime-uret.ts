/**
 * Kelime Bahçem sözlüğünü üretir: icerik/tr-en.json → icerik/kelimeler-tr-en.json
 * Kullanım: npm run kelime:aktar   (içerik değişince `npm run icerik:aktar` sonrası çalıştır)
 *
 * - Her çiçeğin 8 cümlesi (Kalıp + Kelime) cümle bağlamında etiketlenir (wink-pos-tagger),
 *   sözcükler temel biçime indirilir (wink-lemmatizer / WordNet). Tanımlıklar (a, an, the) sayılmaz.
 * - Kalıp (çiçeğin merkezi) birden fazla sözcükse "Phrase" (kalıp ifade) olarak eklenir.
 * - Telaffuz: CMU Pronouncing Dictionary → IPA.
 * - Anlamlar YALNIZ icerik/kaynak/kelimeler.xlsx'ten gelir ("Türkçe anlam" vb. sütunlar). Boşsa anlam boş kalır.
 *   Script bu dosyayı her çalışmada günceller: yeni kelimeler satır olarak eklenir, doldurulmuş hücreler korunur.
 *   "Tür" sütunu doluysa otomatik türün yerine geçer (ör. "Fiil, Edat").
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createRequire } from "node:module";
import { readSheet } from "read-excel-file/node";
import writeXlsxFile from "write-excel-file/node";
import { dictionary as cmu } from "cmu-pronouncing-dictionary";
import { DersPaketiSema } from "../src/lib/icerik/sema";
import { arpabetIpa, atlanirMi, etiketDuzelt, etiketTuru, type Jeton } from "../src/lib/kelime/cikarim";
import {
  KelimeSozluguSema,
  TUR_ADI,
  TURLER,
  cicekKimligi,
  type KelimeSozlugu,
  type Tur,
} from "../src/lib/kelime/sozluk";

const gerek = createRequire(import.meta.url);
const tagger = gerek("wink-pos-tagger")() as { tagSentence(s: string): (Jeton & { tag: string })[] };
const lemmatizer = gerek("wink-lemmatizer") as Record<"noun" | "verb" | "adjective", (s: string) => string>;
const lexicon = gerek("wink-lexicon/src/lexicon.js") as Record<string, string[] | undefined>;
const duzensizFiil = gerek("wink-lexicon/src/irregular-verbs.js") as Record<string, string | undefined>;
/** Sözlük etiketleri; düzensiz fiil çekimleri ("woken", "froze") sözlükte yoksa fiil sayılır. */
const etiketler = (s: string) =>
  Object.hasOwn(lexicon, s) ? lexicon[s] : Object.hasOwn(duzensizFiil, s) ? ["VBN", "VBD"] : undefined;

/** Bundan uzun kalıplar (C1 cümle çerçeveleri) kalıp ifade kartı olmaz; sözcükleri yine eklenir. */
const KALIP_IFADE_SINIRI = 5;

const kok = resolve(import.meta.dirname, "..");
const paket = DersPaketiSema.parse(JSON.parse(readFileSync(resolve(kok, "icerik/tr-en.json"), "utf8")));
const hedef = resolve(kok, "icerik/kelimeler-tr-en.json");
const excel = resolve(kok, "icerik/kaynak/kelimeler.xlsx");

/** Excel sütun adı → ana dil kodu. Yeni dil eklemek için sütun eklemek yeter. */
const ANLAM_SUTUNLARI: Record<string, string> = {
  "Türkçe anlam": "tr",
  "Almanca anlam": "de",
  "İspanyolca anlam": "es",
  "Fransızca anlam": "fr",
  "İtalyanca anlam": "it",
  "Rusça anlam": "ru",
  "Arapça anlam": "ar",
};

function temelBicim(j: Jeton, tur: Tur): string {
  if (j.pos === "NNP" || j.pos === "NNPS") return j.value;
  if (j.normal === "i") return "I";
  if (j.normal === "n't") return "not";
  if (j.pos === "MD") return j.normal.replace(/^wo$/, "will").replace(/^ca$/, "can");
  if (tur === "verb") return fiilKoku(j.normal);
  if (tur === "noun") return lemmatizer.noun(j.normal);
  if (tur === "adjective" && /^JJ[RS]$/.test(j.pos)) return lemmatizer.adjective(j.normal);
  return j.normal;
}

/**
 * Fiilin temel biçimi. Lemmatizer bazen sözlükte fiil olmayan bir köke iner ("hated" → "hat"):
 * o zaman sözlükte fiil olan bir aday aranır ("hate").
 */
function fiilKoku(sozcuk: string): string {
  const fiilMi = (s: string) => (lexicon[s] ?? []).some((t) => t.startsWith("VB"));
  const kok = lemmatizer.verb(sozcuk);
  if (kok === sozcuk || fiilMi(kok) || Object.hasOwn(duzensizFiil, sozcuk)) return kok;
  const aday = [
    sozcuk.replace(/d$/, ""),
    sozcuk.replace(/ed$/, ""),
    sozcuk.replace(/ing$/, "e"),
    sozcuk.replace(/ing$/, ""),
  ];
  return aday.find((a) => a !== sozcuk && fiilMi(a)) ?? kok;
}

function ipa(metin: string): string | undefined {
  const parcalar = metin
    .toLowerCase()
    .split(/\s+/)
    .map((s) => cmu[s.replace(/[^a-z']/g, "")]);
  if (parcalar.some((p) => !p)) return undefined;
  return parcalar.map((p) => arpabetIpa(p!)).join(" ");
}

/** Sözcük cümlede tek başına mı geçiyor ("do" → "don't" içinde değil). Boşluk doldurma bunu kullanır. */
const butunSozcuk = (cumle: string, s: string) =>
  new RegExp(`(^|[^A-Za-z'])${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z'])`).test(cumle);

type Birikim = { w: string; turler: Map<Tur, number>; cicekler: Map<string, number> };
const birikim = new Map<string, Birikim>();
const cicekler: KelimeSozlugu["cicekler"] = {};

function ekle(id: string, w: string, tur: Tur, cicek: string, yaprak: number, yuzey?: string) {
  let b = birikim.get(id);
  if (!b) birikim.set(id, (b = { w, turler: new Map(), cicekler: new Map() }));
  b.turler.set(tur, (b.turler.get(tur) ?? 0) + 1);
  if (!b.cicekler.has(cicek)) {
    b.cicekler.set(cicek, yaprak);
    (cicekler[cicek] ??= []).push(yuzey ? [id, yaprak, yuzey] : [id, yaprak]);
  }
}

paket.seviyeler.forEach((seviye, li) =>
  seviye.kaliplar.forEach((kalip, ki) => {
    const cicek = cicekKimligi(li, ki);
    const ifade = kalip.kalip.replace(/[.…]+$/, "").trim();
    if (/\s/.test(ifade) && ifade.split(/\s+/).length <= KALIP_IFADE_SINIRI)
      ekle(ifade.toLowerCase(), ifade, "phrase", cicek, 0, ifade);
    kalip.ogeler.forEach((oge, yi) => {
      const cumle = `${kalip.kalip} ${oge.kelime}`;
      const ham = tagger.tagSentence(`${kalip.kalip} ${oge.kelime}`).filter((j) => j.tag === "word");
      for (const j of etiketDuzelt(ham, etiketler)) {
        if (atlanirMi(j)) continue;
        const tur = etiketTuru(j.pos, j.normal)!;
        const w = temelBicim(j, tur);
        const id = w.toLowerCase();
        if (!/^[a-z][a-z'-]*$/.test(id)) continue;
        ekle(id, w, tur, cicek, yi, butunSozcuk(cumle, j.value) ? j.value : undefined);
        if (process.env.KELIME_IZ?.split(",").includes(id))
          console.log(id, tur, "|", ham.map((x) => x.value + "/" + x.pos).join(" "));
      }
    });
  }),
);

async function main() {
  // Mustafa'nın kaynağı: anlam ve (doluysa) tür düzeltmesi.
  type ExcelSatiri = { tur?: Tur[]; anlam: Record<string, string>; ham: (string | null)[] };
  const excelVerisi = new Map<string, ExcelSatiri>();
  let anlamBasliklari = Object.keys(ANLAM_SUTUNLARI).slice(0, 1);
  const turAdindan = new Map<string, Tur>(
    TURLER.flatMap((t) => [
      [TUR_ADI[t][0].toLowerCase(), t],
      [TUR_ADI[t][1].toLocaleLowerCase("tr"), t],
    ]),
  );
  if (existsSync(excel)) {
    const [baslik = [], ...satirlar] = await readSheet(readFileSync(excel), "Kelimeler");
    const b = baslik.map((h) => String(h ?? "").trim());
    anlamBasliklari = b.filter((h) => h in ANLAM_SUTUNLARI);
    if (!anlamBasliklari.length) anlamBasliklari = ["Türkçe anlam"];
    for (const s of satirlar) {
      const hucre = (ad: string) => {
        const i = b.indexOf(ad);
        return i < 0 || s[i] == null ? "" : String(s[i]).replace(/\s+/g, " ").trim();
      };
      const kelime = hucre("Kelime");
      if (!kelime) continue;
      const turler = hucre("Tür")
        .split(/[,;/]/)
        // "verb (modal)", "ordinal number" gibi açıklamalı yazımlar da kabul edilir.
        .map((t) =>
          turAdindan.get(
            t
              .replace(/\(.*?\)/g, "")
              .replace(/^\s*ordinal\s+/i, "")
              .trim()
              .toLocaleLowerCase("tr"),
          ),
        )
        .filter((t): t is Tur => !!t);
      const anlam: Record<string, string> = {};
      for (const h of anlamBasliklari) if (hucre(h)) anlam[ANLAM_SUTUNLARI[h]!] = hucre(h);
      excelVerisi.set(kelime.toLowerCase(), { tur: turler.length ? turler : undefined, anlam, ham: [] });
    }
  }

  const sozluk: KelimeSozlugu = {
    surum: 1,
    kaynakDil: paket.kaynakDil,
    hedefDil: paket.hedefDil,
    kelimeler: {},
    cicekler,
  };
  const sirali = [...birikim.entries()].sort(([a], [b]) => a.localeCompare(b, "en"));
  for (const [id, b] of sirali) {
    const toplam = [...b.turler.values()].reduce((x, y) => x + y, 0);
    // Tek seferlik etiket sapmalarını ele: payı %25'ten az ve 3'ten az geçen tür gösterilmez.
    const otomatik = [...b.turler.entries()]
      .sort((x, y) => y[1] - x[1])
      .filter(([, n], i) => i === 0 || (n >= 2 && n / toplam >= 0.2))
      .map(([t]) => t);
    const ex = excelVerisi.get(id);
    const k: KelimeSozlugu["kelimeler"][string] = { w: b.w, t: ex?.tur ?? otomatik };
    const telaffuz = ipa(b.w);
    if (telaffuz) k.ipa = telaffuz;
    if (ex && Object.keys(ex.anlam).length) k.a = ex.anlam;
    sozluk.kelimeler[id] = k;
  }
  KelimeSozluguSema.parse(sozluk);
  writeFileSync(hedef, `${JSON.stringify(sozluk)}\n`);

  // Excel kaynağını güncelle: her kelime bir satır; doldurulmuş anlam ve tür hücreleri korunur.
  const ilkCumle = (id: string) => {
    const [cicek, yaprak] = [...birikim.get(id)!.cicekler.entries()][0]!;
    const [lv, k] = cicek.split("-").map(Number);
    const kalip = paket.seviyeler[lv!]!.kaliplar[k!]!;
    return [`${kalip.kalip} ${kalip.ogeler[yaprak]!.kelime}`, `${paket.seviyeler[lv!]!.ad} · ${kalip.grup}`];
  };
  const veri = [
    ["Kelime", "Tür", ...anlamBasliklari, "Otomatik tür", "Telaffuz", "Örnek cümle", "İlk çiçek", "Çiçek sayısı"],
    ...sirali.map(([id, b]) => {
      const ex = excelVerisi.get(id);
      const k = sozluk.kelimeler[id]!;
      const [ornek, cicek] = ilkCumle(id);
      return [
        b.w,
        ex?.tur ? ex.tur.map((t) => TUR_ADI[t][1]).join(", ") : null,
        ...anlamBasliklari.map((h) => ex?.anlam[ANLAM_SUTUNLARI[h]!] ?? null),
        k.t.map((t) => TUR_ADI[t][1]).join(", "),
        k.ipa ?? null,
        ornek,
        cicek,
        b.cicekler.size,
      ];
    }),
  ];
  await writeXlsxFile(veri as (string | number | null)[][], {
    sheet: "Kelimeler",
    stickyRowsCount: 1,
    columns: [
      { width: 22 },
      { width: 16 },
      ...anlamBasliklari.map(() => ({ width: 24 })),
      { width: 18 },
      { width: 16 },
      { width: 50 },
      { width: 34 },
      { width: 8 },
    ],
  }).toFile(excel);

  const anlamli = Object.values(sozluk.kelimeler).filter((k) => k.a?.tr).length;
  console.log(
    `${Object.keys(sozluk.kelimeler).length} kelime, ${Object.keys(cicekler).length} çiçek; Türkçe anlamı olan: ${anlamli}. → ${hedef}`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
