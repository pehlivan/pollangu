import type { Tur } from "./sozluk";

/**
 * Cümleden kelime çıkarmanın saf kuralları (scripts/kelime-uret.ts kullanır; testli).
 * Etiketler Penn Treebank etiketleridir (wink-pos-tagger çıktısı).
 */

export type Jeton = { value: string; normal: string; pos: string; lemma?: string };

/** Kelime sayılmayan sözcükler: tanımlıklar. */
const ATLANAN = new Set(["a", "an", "the"]);

/** "IN" etiketli ama bağlaç olan sözcükler (yan cümle bağlaçları). */
const YAN_BAGLAC = new Set([
  "because",
  "if",
  "although",
  "though",
  "unless",
  "whether",
  "while",
  "whereas",
  "that",
  "than",
  "so",
]);

const OZNE = new Set(["i", "you", "he", "she", "we", "they"]);
const DO = new Set(["do", "does", "did"]);
const OL = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "'m",
  "'re",
  "'s",
  "feel",
  "felt",
  "get",
  "got",
  "seem",
]);
const HAREKET = new Set([
  "go",
  "went",
  "gone",
  "come",
  "came",
  "get",
  "got",
  "been",
  "return",
  "returned",
  "travel",
  "fly",
  "flew",
  "move",
  "moved",
  "walk",
  "drive",
  "back",
]);

/** Penn etiketi → Kelime Bahçem türü; kelime sayılmayacaksa `null`. */
export function etiketTuru(pos: string, normal: string): Tur | null {
  if (/^NN/.test(pos)) return "noun";
  if (/^VB/.test(pos) || pos === "MD") return "verb";
  if (/^JJ/.test(pos)) return "adjective";
  if (/^RB/.test(pos) || pos === "WRB" || pos === "RP") return "adverb";
  if (["PRP", "PRP$", "WP", "WP$", "EX"].includes(pos)) return "pronoun";
  if (pos === "IN") return YAN_BAGLAC.has(normal) ? "conjunction" : "preposition";
  if (pos === "TO") return "preposition";
  if (pos === "CC") return "conjunction";
  if (pos === "UH") return "interjection";
  if (["DT", "PDT", "WDT"].includes(pos)) return ATLANAN.has(normal) ? null : "determiner";
  if (pos === "CD") return /^\d/.test(normal) ? null : "number";
  return null;
}

/** Sözlükte (wink-lexicon) bir sözcüğün alabileceği etiketler. */
export type Sozcukluk = (sozcuk: string) => readonly string[] | undefined;

/**
 * Etiketleyicinin kısa cümlelerde bilinen hatalarını düzeltir:
 * - Yardımcı fiilden (do/does/did, will, can, to + fiil) sonra gelen ve sözlükte fiil olabilen sözcük fiildir:
 *   "doesn't like" → like/VB. Soru cümlesinde araya bir özne girebilir: "Do you like", "When did you arrive".
 * - Belirleyici/iyelikten sonra temel fiil gibi etiketlenen ama isim olabilen sözcük isimdir: "that time" → NN.
 * Düzeltilen jetonun `lemma` alanı silinir; çağıran yeniden hesaplar.
 */
export function etiketDuzelt(jetonlar: Jeton[], sozluk: Sozcukluk): Jeton[] {
  const s = jetonlar.map((j) => ({ ...j }));
  let fiilBekle = false;
  let ozneHakki = false;
  s.forEach((j, i) => {
    const izinli = sozluk(j.normal) ?? [];
    const onceki = s[i - 1];
    // Cümle başındaki büyük harf özel isim sanılır ("Last year", "Welcome back"): sözlükteki en sık etiket.
    if (i === 0 && /^NNP/.test(j.pos) && izinli[0]) {
      j.pos = izinli[0];
      delete j.lemma;
    }
    // Cümle içinde büyük harfle başlayan sözcük özel isimdir ("to Japan", "speak French").
    if (i > 0 && /^[A-Z]/.test(j.value) && j.normal !== "i" && !/^NNP/.test(j.pos)) {
      j.pos = "NNP";
      delete j.lemma;
    }
    // Hareket fiili + to + isim: "go to bed", "been to Japan", "go to work" ("going to" gelecek zamanı hariç).
    if (
      onceki?.pos === "TO" &&
      j.pos === "VB" &&
      HAREKET.has(s[i - 2]?.lemma ?? s[i - 2]?.normal ?? "") &&
      s[i - 2]?.normal !== "going" &&
      /^NN/.test(izinli[0] ?? "")
    ) {
      j.pos = "NN";
      delete j.lemma;
      fiilBekle = false;
      return;
    }
    // Belirleyici/iyelikten sonra -ing isimdir: "the fundraising", "their handwriting".
    if (j.pos === "VBG" && onceki && ["DT", "PRP$"].includes(onceki.pos)) {
      j.pos = "NN";
      j.lemma = j.normal;
    }
    // Özne zamirinden hemen sonra fiil gelir: "I like coffee", "She likes tea", "Let's go".
    const ozneden =
      onceki &&
      ((OZNE.has(onceki.normal) && !/^(IN|VB|TO)/.test(s[i - 2]?.pos ?? "")) ||
        (onceki.normal === "'s" && s[i - 2]?.normal === "let"));
    if (ozneden && !/^(VB|MD|RB)/.test(j.pos) && izinli.some((t) => /^VB/.test(t))) {
      j.pos = /s$/.test(j.normal) && onceki.normal !== "'s" ? "VBZ" : "VB";
      delete j.lemma;
    }
    // "very tired", "am married": durum bildiren geçmiş ortaç sıfattır.
    if (
      (j.pos === "VBN" || j.pos === "VBD") &&
      onceki &&
      (/^RB/.test(onceki.pos) || OL.has(onceki.normal)) &&
      izinli.includes("JJ")
    ) {
      j.pos = "JJ";
      delete j.lemma;
    }
    if (fiilBekle) {
      if (/^RB/.test(j.pos) || j.normal === "n't" || j.normal === "not") return;
      if (ozneHakki && ["PRP", "NNP", "NN"].includes(j.pos)) {
        ozneHakki = false;
        return;
      }
      if (!/^VB/.test(j.pos) && izinli.some((t) => /^VB/.test(t))) {
        j.pos = "VB";
        delete j.lemma;
      }
      fiilBekle = false;
    }
    if (
      onceki &&
      ["DT", "PRP$", "JJ"].includes(onceki.pos) &&
      (j.pos === "VB" || j.pos === "VBP") &&
      izinli.some((t) => /^NN/.test(t))
    ) {
      j.pos = "NN";
      delete j.lemma;
    }
    const yardimci = j.pos === "MD" || (DO.has(j.normal) && /^VB/.test(j.pos)) || j.pos === "TO";
    if (yardimci) {
      fiilBekle = j.pos !== "TO" || /^VB/.test(sozluk(s[i + 1]?.normal ?? "")?.[0] ?? "");
      const soruBasi = i === 0 || ["WRB", "WP"].includes(onceki?.pos ?? "");
      ozneHakki = j.pos !== "TO" && soruBasi;
    }
  });
  // Sözlükte kaydı olan sözcüğün türü sözlüğün izin verdiği türlerden biri olmalı ("spicy" yalnız sıfat olabilir).
  for (const j of s) {
    const izinli = sozluk(j.normal);
    if (!izinli?.length || /^NNP/.test(j.pos)) continue;
    const tur = etiketTuru(j.pos, j.normal);
    if (tur && !izinli.some((t) => etiketTuru(t, j.normal) === tur)) {
      j.pos = izinli[0]!;
      delete j.lemma;
    }
  }
  return s;
}

export const atlanirMi = (j: Jeton): boolean => ATLANAN.has(j.normal) || etiketTuru(j.pos, j.normal) === null;

// --- Telaffuz: CMU (ARPAbet) → IPA -------------------------------------------------------------

const UNLU: Record<string, string> = {
  AA: "ɑ",
  AE: "æ",
  AH: "ʌ",
  AO: "ɔ",
  AW: "aʊ",
  AY: "aɪ",
  EH: "ɛ",
  ER: "ɝ",
  EY: "eɪ",
  IH: "ɪ",
  IY: "i",
  OW: "oʊ",
  OY: "ɔɪ",
  UH: "ʊ",
  UW: "u",
};
const UNSUZ: Record<string, string> = {
  B: "b",
  CH: "tʃ",
  D: "d",
  DH: "ð",
  F: "f",
  G: "ɡ",
  HH: "h",
  JH: "dʒ",
  K: "k",
  L: "l",
  M: "m",
  N: "n",
  NG: "ŋ",
  P: "p",
  R: "ɹ",
  S: "s",
  SH: "ʃ",
  T: "t",
  TH: "θ",
  V: "v",
  W: "w",
  Y: "j",
  Z: "z",
  ZH: "ʒ",
};
/** Hece başında birlikte durabilen ünsüz ikilileri (vurgu işareti bunların önüne konur). */
const BASLANGIC = new Set([
  "pl",
  "pɹ",
  "bl",
  "bɹ",
  "tɹ",
  "dɹ",
  "kl",
  "kɹ",
  "ɡl",
  "ɡɹ",
  "fl",
  "fɹ",
  "θɹ",
  "ʃɹ",
  "sp",
  "st",
  "sk",
  "sm",
  "sn",
  "sl",
  "sw",
  "tw",
  "kw",
  "dw",
  "pj",
  "bj",
  "kj",
  "fj",
  "mj",
  "vj",
  "hj",
]);

/**
 * CMU telaffuzunu ("N OW1") IPA'ya çevirir: "noʊ". Birincil vurgu (1) hecenin başına ˈ olarak yazılır;
 * tek heceli sözcükte vurgu işareti konmaz. Vurgusuz AH "ə", vurgusuz ER "ɚ" olur.
 */
export function arpabetIpa(arpabet: string): string {
  const sesler = arpabet.trim().split(/\s+/);
  const parcalar: { ipa: string; unlu: boolean; vurgu: boolean }[] = sesler.map((s) => {
    const m = /^([A-Z]+)([012])?$/.exec(s);
    if (!m) return { ipa: "", unlu: false, vurgu: false };
    const [, ses, v] = m;
    if (ses! in UNLU) {
      let ipa = UNLU[ses!]!;
      if (v === "0" && ses === "AH") ipa = "ə";
      if (v === "0" && ses === "ER") ipa = "ɚ";
      return { ipa, unlu: true, vurgu: v === "1" };
    }
    return { ipa: UNSUZ[ses!] ?? "", unlu: false, vurgu: false };
  });
  const heceSayisi = parcalar.filter((p) => p.unlu).length;
  const cikti = parcalar.map((p) => p.ipa);
  if (heceSayisi > 1) {
    const i = parcalar.findIndex((p) => p.vurgu);
    if (i > 0) {
      // Vurgulu ünlünün önündeki ünsüzlerden hece başına düşenler: biri, ya da geçerli bir ikili.
      let bas = i;
      if (bas > 0 && !parcalar[bas - 1]!.unlu) bas--;
      if (bas > 0 && !parcalar[bas - 1]!.unlu && BASLANGIC.has(cikti[bas - 1]! + cikti[bas]!)) bas--;
      cikti[bas] = `ˈ${cikti[bas]}`;
    } else if (i === 0) cikti[0] = `ˈ${cikti[0]}`;
  }
  return cikti.join("");
}
