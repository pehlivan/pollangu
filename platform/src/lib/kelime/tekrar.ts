import { levenshtein, normalize } from "@/lib/ogrenme/cevap";
import { karistir } from "@/lib/uygulama/yardimci";
import { tekrarZamani, zorMu, YENI_GUN, type BahceKelimesi, type Giris, type Tekrar } from "./bahce";
import { anlam } from "./sozluk";

/**
 * Basit aralıklı tekrar (Leitner kutuları). Doğru cevap kelimeyi bir üst kutuya taşır ve tekrarı
 * kutunun aralığı kadar erteler; yanlış cevap ilk kutuya döndürür, ertesi gün yeniden sorulur.
 * Çiçek ilerlemesine ve XP'ye dokunmaz. İleride SM-2 gibi bir algoritmaya geçmek için yalnız
 * `cevapla` değişir; kayıt biçimi (kutu, sonraki gün, doğru/yanlış) yeterlidir.
 */
export const ARALIK = [0, 1, 2, 4, 7, 15, 30] as const;

export function cevapla(g: Giris, dogru: boolean, bugun: number): Giris {
  const r: Tekrar = g.r ?? { k: 0, s: bugun, d: 0, y: 0 };
  const k = dogru ? Math.min(ARALIK.length - 1, r.k + 1) : 0;
  return {
    ...g,
    r: { k, s: bugun + (dogru ? ARALIK[k]! : 1), d: r.d + (dogru ? 1 : 0), y: r.y + (dogru ? 0 : 1), t: bugun },
  };
}

/** "Öğrendim" işaretlenince kelime en az 4. kutuya çıkar (bir hafta sonra sorulur); "Tekrar etmeliyim" bugün. */
export function durumaGoreZamanla(g: Giris, bugun: number): Giris {
  const r: Tekrar = g.r ?? { k: 0, s: bugun, d: 0, y: 0 };
  if (g.d === "b" && r.k < 4) return { ...g, r: { ...r, k: 4, s: bugun + ARALIK[4] } };
  if (g.d === "t") return { ...g, r: { ...r, s: Math.min(r.s, bugun) } };
  return g;
}

export const KAYNAKLAR = ["tekrar", "zor", "favori", "yeni", "hepsi"] as const;
export type Kaynak = (typeof KAYNAKLAR)[number];
export const KAYNAK_ADI: Record<Kaynak, string> = {
  tekrar: "Tekrar zamanı gelenler",
  zor: "Zorlandıklarım",
  favori: "Favorilerim",
  yeni: "Yeni öğrendiklerim",
  hepsi: "Tüm kelimelerim",
};

export function kaynaktakiler(liste: BahceKelimesi[], kaynak: Kaynak, bugun: number): BahceKelimesi[] {
  switch (kaynak) {
    case "tekrar":
      return liste.filter((k) => tekrarZamani(k.g, bugun));
    case "zor":
      return liste.filter((k) => zorMu(k.g));
    case "favori":
      return liste.filter((k) => k.g.f);
    case "yeni":
      return liste.filter((k) => bugun - k.g.i < YENI_GUN);
    case "hepsi":
      return liste;
  }
}

/** Oturumdaki kelimeler: zorlananlar ve en uzun süredir bekleyenler önce, en fazla `n`. */
export function oturumSec(
  liste: BahceKelimesi[],
  kaynak: Kaynak,
  bugun: number,
  n = 10,
  rastgele: () => number = Math.random,
): BahceKelimesi[] {
  const aday = karistir(kaynaktakiler(liste, kaynak, bugun), rastgele);
  if (kaynak === "tekrar" || kaynak === "zor")
    aday.sort((a, b) => Number(zorMu(b.g)) - Number(zorMu(a.g)) || (a.g.r?.s ?? a.g.i) - (b.g.r?.s ?? b.g.i));
  return aday.slice(0, n);
}

// --- Sorular -------------------------------------------------------------------------------------

/** Kelimenin içerikteki örnek cümlesi. `tr` yalnız ana dil içerik dili (Türkçe) ise vardır. */
export type Ornek = { en: string; tr?: string; cicek: string; baslik: string; yuzey?: string };

export const SORU_TURLERI = ["kart", "anlam", "ingilizce", "secmeli"] as const;
export type SoruTuru = (typeof SORU_TURLERI)[number];
export const SORU_ADI: Record<SoruTuru, [string, string]> = {
  kart: ["Kelime kartları", "Kartı çevir, bildin mi söyle"],
  anlam: ["İngilizce → anlam", "İngilizce kelimeyi görüp anlamını bul"],
  ingilizce: ["Anlam → İngilizce", "Anlamını görüp İngilizcesini yaz"],
  secmeli: ["Çoktan seçmeli", "Cümledeki boşluğa doğru kelimeyi seç"],
};

/** Hedef dilin adı ve "-sini" hâli (sesli uyumu dile göre). */
const HEDEF_ADI: Record<string, [string, string]> = {
  en: ["İngilizce", "İngilizcesini"],
  es: ["İspanyolca", "İspanyolcasını"],
  de: ["Almanca", "Almancasını"],
  fr: ["Fransızca", "Fransızcasını"],
  it: ["İtalyanca", "İtalyancasını"],
  ar: ["Arapça", "Arapçasını"],
  ru: ["Rusça", "Rusçasını"],
  tr: ["Türkçe", "Türkçesini"],
};

/** Soru türünün adı ve açıklaması, öğrenilen dile göre ("Anlam → İspanyolca"). */
export function soruAdi(t: SoruTuru, hedefDil: string): [string, string] {
  const [ad, belirtme] = HEDEF_ADI[hedefDil] ?? HEDEF_ADI.en!;
  return SORU_ADI[t].map((x) => x.replace("İngilizcesini", belirtme).replaceAll("İngilizce", ad)) as [string, string];
}

/** "İngilizcesini yaz" gibi kısa yönergeler için dilin "-sini" hâli. */
export const hedefBelirtme = (hedefDil: string): string => (HEDEF_ADI[hedefDil] ?? HEDEF_ADI.en!)[1];

export type Soru =
  | { tur: "kart"; k: BahceKelimesi; ornek?: Ornek }
  /** Anlam seçimi: seçenekler ana dildeki anlamlar ya da (anlam yoksa) cümle çevirileri. */
  | { tur: "anlam"; k: BahceKelimesi; ornek?: Ornek; ipucu: "kelime" | "cumle"; secenekler: string[]; dogru: string }
  /** İngilizcesini yazma: ana dildeki anlam ya da (yoksa) boşluklu cümle + çevirisi. */
  | { tur: "ingilizce"; k: BahceKelimesi; ornek?: Ornek; anlam?: string; bosluklu?: string; kabul: string[] }
  | { tur: "secmeli"; k: BahceKelimesi; ornek: Ornek; bosluklu: string; secenekler: string[]; dogru: string };

const BOSLUK = "_____";

/**
 * Cümlede kelimenin geçtiği biçimi bulur ("know" → "knows", "be" → "am"), bulamazsa `null`.
 * Kalıp ifade cümlenin başındaki kalıbın kendisidir.
 */
export function yuzeyBicimi(cumle: string, k: BahceKelimesi): string | null {
  const kucuk = cumle.toLowerCase();
  if (k.s.t.includes("phrase")) return kucuk.startsWith(k.id) ? cumle.slice(0, k.id.length) : null;
  const sozcukler = cumle.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const id = k.id;
  const ozel: Record<string, string[]> = {
    be: [
      "am",
      "is",
      "are",
      "was",
      "were",
      "been",
      "being",
      "be",
      "i'm",
      "you're",
      "he's",
      "she's",
      "it's",
      "we're",
      "they're",
    ],
    have: ["have", "has", "had", "having", "i've", "we've", "you've", "they've"],
    not: [
      "not",
      "don't",
      "doesn't",
      "didn't",
      "isn't",
      "aren't",
      "wasn't",
      "weren't",
      "can't",
      "won't",
      "shouldn't",
      "wouldn't",
      "couldn't",
      "haven't",
      "hasn't",
      "hadn't",
    ],
    will: ["will", "won't", "i'll", "you'll", "we'll", "they'll", "he'll", "she'll", "it'll"],
    i: ["i", "i'm", "i've", "i'll", "i'd"],
  };
  const adaylar = ozel[id];
  for (const s of sozcukler) {
    const l = s.toLowerCase();
    if (adaylar ? adaylar.includes(l) : l === id) return s;
  }
  if (adaylar) return null;
  // Düzenli çekimler: -s, -es, -ed, -ing, -er, -est, -ies, -ied; son harf düşmesi/ikizlenmesi.
  const kok = id.replace(/e$/, "").replace(/y$/, "");
  for (const s of sozcukler) {
    const l = s.toLowerCase();
    if (
      l.length <= id.length + 4 &&
      l.startsWith(kok) &&
      kok.length >= 3 &&
      /^(s|es|ed|d|ing|er|est|ies|ied|ier|iest|.(ed|ing|er|est))?$/.test(l.slice(kok.length).replace(/^e/, ""))
    )
      return s;
  }
  return null;
}

/** Kelimeyi (bütün sözcük olarak ilk geçtiği yerde) boşlukla değiştirir. */
export function boslukla(cumle: string, yuzey: string): string {
  const kacis = yuzey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(`(^|[^A-Za-z'])(${kacis})(?![A-Za-z'])`).exec(cumle);
  if (!m) return cumle;
  const i = m.index + m[1]!.length;
  return `${cumle.slice(0, i)}${BOSLUK}${cumle.slice(i + yuzey.length)}`;
}

/** Kelime yazma cevabı: kısa kelimede birebir, 5+ harfte bir harf hatası kabul. */
export function kelimeDogruMu(verilen: string, kabul: string[]): boolean {
  const a = normalize(verilen);
  if (!a) return false;
  return kabul.some((k) => {
    const b = normalize(k);
    return a === b || (b.length >= 5 && levenshtein(a, b) <= 1);
  });
}

/**
 * Artikelli ya da iki biçimli yazımın yalın hâlleri, yazmada bunlar da doğru sayılır:
 * Almanca "der Abend" → "Abend", "sich ärgern" → "ärgern"; İtalyanca "l'acqua" → "acqua",
 * "il cugino / la cugina" → "il cugino", "cugino", "la cugina", "cugina".
 */
export function yalinBicimler(w: string): string[] {
  const parcalar = w.split(" / ");
  const o = parcalar.length > 1 ? [...parcalar] : [];
  for (const p of parcalar) {
    const y =
      /^(?:der|die|das|sich|il|lo|la|i|gli|le|un|uno|una|el|los|las) (.+)$/.exec(p)?.[1] ??
      /^(?:l|un)['’](.+)$/.exec(p)?.[1];
    if (y) o.push(y);
  }
  return o;
}

/**
 * Bir kelime için istenen türde soru üretir. Gerekli veri yoksa (anlam bilinmiyor, cümlede
 * kelime bulunamadı) uygun bir türe düşer; tahmini anlam asla gösterilmez.
 */
export function soruUret(
  tur: SoruTuru,
  k: BahceKelimesi,
  havuz: BahceKelimesi[],
  ornekler: Map<string, Ornek>,
  anaDil: string | undefined,
  rastgele: () => number = Math.random,
): Soru {
  const ornek = ornekler.get(k.id);
  const digerleri = karistir(
    havuz.filter((x) => x.id !== k.id),
    rastgele,
  );
  const m = anlam(k.s, anaDil);
  const yuzey = ornek ? (ornek.yuzey ?? yuzeyBicimi(ornek.en, k)) : null;

  if (tur === "anlam") {
    if (m) {
      const yanlis = [...new Set(digerleri.map((x) => anlam(x.s, anaDil)).filter((x): x is string => !!x && x !== m))];
      if (yanlis.length >= 3)
        return { tur, k, ornek, ipucu: "kelime", dogru: m, secenekler: karistir([m, ...yanlis.slice(0, 3)], rastgele) };
    }
    if (ornek?.tr) {
      const yanlis = [
        ...new Set(digerleri.map((x) => ornekler.get(x.id)?.tr).filter((x): x is string => !!x && x !== ornek.tr)),
      ];
      if (yanlis.length >= 3)
        return {
          tur,
          k,
          ornek,
          ipucu: "cumle",
          dogru: ornek.tr,
          secenekler: karistir([ornek.tr, ...yanlis.slice(0, 3)], rastgele),
        };
    }
    return { tur: "kart", k, ornek };
  }

  if (tur === "ingilizce") {
    // "quedar(se)": dönüşlü yazımlı fiilde "quedar" da "quedarse" de doğru.
    const donuslu = /^(.+)\(se\)$/.exec(k.s.w)?.[1];
    const kabul = [
      k.s.w,
      ...(donuslu ? [donuslu, `${donuslu}se`] : []),
      ...yalinBicimler(k.s.w),
      ...(yuzey ? [yuzey] : []),
    ];
    if (m) return { tur, k, ornek, anlam: m, kabul };
    if (ornek?.tr && yuzey) return { tur, k, ornek, bosluklu: boslukla(ornek.en, yuzey), kabul };
    return { tur: "kart", k, ornek };
  }

  if (tur === "secmeli" && ornek && yuzey) {
    const ayniTur = digerleri.filter((x) => x.s.t[0] === k.s.t[0] && x.s.w.toLowerCase() !== yuzey.toLowerCase());
    const secim = [...ayniTur, ...digerleri.filter((x) => !ayniTur.includes(x))]
      .map((x) => x.s.w)
      .filter((w, i, a) => a.indexOf(w) === i && w.toLowerCase() !== k.s.w.toLowerCase())
      .slice(0, 3);
    if (secim.length >= 3)
      return {
        tur,
        k,
        ornek,
        bosluklu: boslukla(ornek.en, yuzey),
        dogru: k.s.w,
        secenekler: karistir([k.s.w, ...secim], rastgele),
      };
  }
  if (tur === "secmeli") return soruUret("anlam", k, havuz, ornekler, anaDil, rastgele);
  return { tur: "kart", k, ornek };
}
