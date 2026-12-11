import { z } from "zod";

/**
 * Kelime Bahçem sözlüğü: içerikteki cümlelerden üretilir (`npm run kelime:aktar`,
 * bkz. scripts/kelime-uret.ts) ve `icerik/kelimeler-<kaynak>-<hedef>.json` olarak saklanır.
 *
 * - Kelime kimliği temel sözlük biçimidir (lemma, küçük harf): "knows", "knew" → "know".
 *   Kalıp ifadeler (çiçeğin merkezindeki kalıp) boşluk içerdiği için tek kelimelerle çakışmaz.
 * - Tür, kelimenin içerikteki cümlelerde aldığı dilbilgisel görevlerdir (birden fazla olabilir).
 * - Anlam yalnız Mustafa'nın doldurduğu kaynaktan gelir (`icerik/kaynak/kelimeler.xlsx`);
 *   bilinmiyorsa boştur, tahmin edilmez.
 */

export const TURLER = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "interjection",
  "determiner",
  "number",
  "phrase",
] as const;
export type Tur = (typeof TURLER)[number];

/** Kartta gösterilen ad: İngilizce — Türkçe. */
export const TUR_ADI: Record<Tur, [string, string]> = {
  noun: ["Noun", "İsim"],
  verb: ["Verb", "Fiil"],
  adjective: ["Adjective", "Sıfat"],
  adverb: ["Adverb", "Zarf"],
  pronoun: ["Pronoun", "Zamir"],
  preposition: ["Preposition", "Edat"],
  conjunction: ["Conjunction", "Bağlaç"],
  interjection: ["Interjection", "Ünlem"],
  determiner: ["Determiner", "Belirleyici"],
  number: ["Number", "Sayı"],
  phrase: ["Phrase", "Kalıp ifade"],
};

export const SozlukKelimesiSema = z.object({
  /** Gösterilen biçim ("know", "I", "London", "I would like to"). */
  w: z.string().min(1),
  /** Türler, en sık kullanılandan başlayarak. */
  t: z.array(z.enum(TURLER)).min(1),
  /** Amerikan İngilizcesi IPA (CMU sözlüğünden); sözlükte yoksa yok. */
  ipa: z.string().optional(),
  /** Ana dil kodu → anlam. Yalnız doğrulanmış kaynak; yoksa alan yok. */
  a: z.record(z.string(), z.string().min(1)).optional(),
});

export const KelimeSozluguSema = z.object({
  surum: z.literal(1),
  kaynakDil: z.string(),
  hedefDil: z.string(),
  kelimeler: z.record(z.string(), SozlukKelimesiSema),
  /**
   * Çiçek kimliği ("seviye-kalıp", ör. "0-12") → [kelime kimliği, örnek cümlenin yaprak indeksi,
   * kelimenin o cümlede yazıldığı biçim ("knows"; kısaltmanın parçasıysa yok)].
   */
  cicekler: z.record(
    z.string(),
    z.array(
      z.union([
        z.tuple([z.string(), z.number().int().min(0)]),
        z.tuple([z.string(), z.number().int().min(0), z.string()]),
      ]),
    ),
  ),
});

export type SozlukKelimesi = z.infer<typeof SozlukKelimesiSema>;
export type KelimeSozlugu = z.infer<typeof KelimeSozluguSema>;

/** Çiçek kimliği: seviye ve kalıp indeksi. */
export const cicekKimligi = (seviye: number, kalip: number): string => `${seviye}-${kalip}`;

export function cicekKimligiCoz(id: string): { lv: number; k: number } | null {
  const m = /^(\d+)-(\d+)$/.exec(id);
  return m ? { lv: Number(m[1]), k: Number(m[2]) } : null;
}

/** Profildeki kategoriler. "other" zamir, edat, bağlaç, ünlem, belirleyici ve sayıları toplar. */
export const KATEGORILER = ["all", "noun", "verb", "adjective", "adverb", "other", "phrase", "favorite"] as const;
export type Kategori = (typeof KATEGORILER)[number];

export const KATEGORI_ADI: Record<Kategori, [string, string]> = {
  all: ["All Words", "Tümü"],
  noun: ["Nouns", "İsimler"],
  verb: ["Verbs", "Fiiller"],
  adjective: ["Adjectives", "Sıfatlar"],
  adverb: ["Adverbs", "Zarflar"],
  other: ["Other Words", "Diğer"],
  phrase: ["Phrases", "Kalıplar"],
  favorite: ["Favorites", "Favoriler"],
};

const ANA_TURLER = new Set<Tur>(["noun", "verb", "adjective", "adverb", "phrase"]);

/** Kelime bu kategoriye girer mi (favori bilgisi ayrıca verilir). Bir kelime birden fazla kategoride olabilir. */
export function kategoride(k: SozlukKelimesi, kategori: Kategori, favori: boolean): boolean {
  if (kategori === "all") return true;
  if (kategori === "favorite") return favori;
  if (kategori === "other") return k.t.some((t) => !ANA_TURLER.has(t));
  return k.t.includes(kategori);
}

/** Ana dildeki anlam; bilinmiyorsa `null` (tahmin yok). */
export const anlam = (k: SozlukKelimesi, anaDil: string | undefined): string | null =>
  (anaDil && k.a?.[anaDil]) || null;
