/**
 * İngilizce dışındaki diller için Kelime Bahçem sözlüğü: hazır kelime listesinden üretilir.
 * Kullanım: npm run kelime:liste -- es   (ya da derslerle birlikte: npm run icerik:dil -- es)
 *   (icerik/kaynak/es/kelimeler.xlsx + icerik/tr-es.json → icerik/kelimeler-tr-es.json)
 *
 * İngilizcede kelimeler cümlelerden otomatik çıkarılır (scripts/kelime-uret.ts); öbür dillerde liste
 * editörden hazır gelir: Kelime | Tür | Türkçe anlam | Otomatik tür | Telaffuz | Örnek cümle | İlk çiçek | Çiçek sayısı
 * - Kimlik `<dil>:<kelime>` biçimindedir ("es:quedar"): Kelime Bahçem tek koleksiyondur, diller karışmaz.
 * - Anlam YALNIZ "Türkçe anlam" sütunundan gelir; tahmin yok.
 * - Kelime ilk geçtiği çiçeğe ("İlk çiçek" + "Örnek cümle") kesin bağlanır. Öbür çiçekler cümlelerde
 *   sözlük biçiminin ya da yakın çekiminin (isim/sıfat: -s, -es, -a, -as, -os; fiil: gövde + kısa ek) geçtiği
 *   yerlerden bulunur. Bulunamazsa kelime yalnız ilk çiçeğiyle kalır.
 * Herhangi bir sorun varsa dosya yazılmaz ve sorunlar listelenir.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readSheet } from "read-excel-file/node";
import { DersPaketiSema } from "../src/lib/icerik/sema";
import { tamCumle } from "../src/lib/icerik/yardimci";
import { cicekKimligi, KelimeSozluguSema, TURLER, type KelimeSozlugu, type Tur } from "../src/lib/kelime/sozluk";

const dil = process.argv[2];
if (!dil || dil === "en") {
  console.error("Dil kodu ver (ör. es). İngilizce sözlük `npm run kelime:aktar` ile üretilir.");
  process.exit(1);
}
const kok = resolve(import.meta.dirname, "..");
const paket = DersPaketiSema.parse(JSON.parse(readFileSync(resolve(kok, `icerik/tr-${dil}.json`), "utf8")));
const hedef = resolve(kok, `icerik/kelimeler-tr-${dil}.json`);
const sorunlar: string[] = [];
const uyarilar: string[] = [];
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());
/** Karşılaştırma için: küçük harf, noktalama yok (¿ ¡ ? ! , . dahil). */
/** Arapça karşılaştırma: harekeler, tatvil ve hemze/med işaretleri atılır (أ إ آ → ا). */
const harekesiz = (s: string) =>
  s.normalize("NFD").replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
/**
 * Arapça eşleşme iskeleti: kısa ünlüler, sükûn ve tenvin atılır (cümlede son harfin harekesi
 * i'râba göre değişir), şedde ve hemze kalır: "أَنْ" ≠ "إِنْ" ≠ "أَنَّ", "كَاتِب" ≠ "كُتَّاب".
 */
const iskelet = (s: string) =>
  s.normalize("NFD").replace(/[\u0610-\u061A\u064B-\u0650\u0652\u0656-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
/** Rusça: vurgu işareti (´, U+0301) karşılaştırmada atılır; й ve ё korunur. */
const vurgusuz = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\u0301/g, "")
    .normalize("NFC");
const sade = (s: string) =>
  (dil === "ar" ? harekesiz(s) : dil === "ru" ? vurgusuz(s) : s)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
const sozcukler = (s: string) => {
  // Arapça: harekeler (\p{M}) sözcüğün parçasıdır; yüzey biçimi harekeli kalır.
  if (dil === "ar") return s.match(/[\p{L}\p{M}]+/gu) ?? [];
  // Rusça: vurgu işareti sözcüğün parçası; "что-то", "по-русски" bölünmez.
  if (dil === "ru") return s.match(/\p{L}[\p{L}\p{M}-]*/gu)?.map((w) => w.replace(/-+$/, "")) ?? [];
  const ham = s.match(/[\p{L}][\p{L}'’-]*/gu) ?? [];
  if (dil === "it")
    // İtalyanca: "l'acqua", "dell'anno", "un'amica" → "acqua", "anno", "amica".
    return ham.map((w) => (lemmalar.has(w.toLowerCase()) ? w : w.replace(/^\p{L}+['’]/u, ""))).filter(Boolean);
  if (dil !== "fr") return ham;
  // Fransızca: "l'homme" → "homme", "pouvez-vous" → "pouvez", "vous"; listedeki biçimler
  // ("aujourd'hui", "grands-parents") bölünmez.
  return ham.flatMap((w) =>
    lemmalar.has(w.toLowerCase().replace(/’/g, "'"))
      ? [w]
      : w
          .replace(/^(?:[ljdnmtsc]|qu|jusqu|lorsqu|puisqu)['’]/i, "")
          .split("-")
          .filter(Boolean),
  );
};

/** Listede geçen, sözlük türlerinde karşılığı olan adlar (Almanca "article", "particle"). */
const TUR_ESI: Record<string, Tur> = {
  article: "determiner",
  particle: "adverb",
  // Fransızca listedeki tür adları ("nom masculin", "nom féminin pluriel" → isim).
  nom: "noun",
  verbe: "verb",
  adjectif: "adjective",
  adverbe: "adverb",
  pronom: "pronoun",
  préposition: "preposition",
  conjonction: "conjunction",
  déterminant: "determiner",
  nombre: "number",
  expression: "phrase",
  // Arapça listede.
  "proper noun": "noun",
  "question word": "pronoun",
};

/** "noun (m)", "verb (modal)", "noun (plural)" gibi yazımlar da kabul edilir. */
function tur(ham: string): Tur | undefined {
  const t = ham
    .replace(/\(.*?\)/g, "")
    .trim()
    .toLowerCase();
  return (TURLER as readonly string[]).includes(t) ? (t as Tur) : (TUR_ESI[t] ?? TUR_ESI[t.split(" ")[0]!]);
}

/** Cümlede aranacak sözlük biçimi: İspanyolca "quedar(se)" → "quedar", Almanca "der Abend" → "abend", "sich ärgern" → "ärgern". */
const lemmaOf = (yazim: string) =>
  (dil === "ar" ? iskelet(yazim) : dil === "ru" ? vurgusuz(yazim) : yazim)
    .replace(/\(se\)$/, "")
    .replace(/^(?:der|die|das|sich) /i, "")
    .toLowerCase();

/** Düzenli fiil ekleri (şimdiki, geçmiş, bileşik, gelecek, koşul, dilek kipi); düzensiz fiiller yalnız tam biçimle eşleşir. */
const FIIL_EKLERI: Record<string, string[]> = {
  ar: "o as a amos áis an é aste ó asteis aron aba abas ábamos aban ado ada ados adas ando ar aré arás ará aremos arán aría arías aríamos arían e es emos en ara aras áramos aran".split(
    " ",
  ),
  er: "o es e emos éis en í iste ió imos ieron ía ías íamos ían ido ida idos idas iendo er eré erás erá eremos erán ería erías eríamos erían a as amos an iera ieras iéramos ieran".split(
    " ",
  ),
  ir: "o es e imos ís en í iste ió ieron ía ías íamos ían ido ida idos idas iendo ir iré irás irá iremos irán iría irías iríamos irían a as amos an iera ieras iéramos ieran".split(
    " ",
  ),
};
const ZAMIR_EKI = /^(?:me|te|se|lo|la|le|nos|os|los|las|les)+$/;

/**
 * Kelimenin cümlede geçebilecek biçimini tanır mı? Bilerek dar tutulur: yanlış bağ ("caso" → "casa")
 * kelimeyi ilgisiz çiçeğe ekler; eksik bağda kelime yine ilk çiçeğinden gelir.
 */
function eslesir(lemma: string, t: Tur, sozcuk: string, yazim: string, bas: boolean): boolean {
  if (dil === "de") {
    // Almanca nezaket zamirleri ("Sie", "Ihr") yalnız büyük harfle yazıldıkları yerde.
    if (t !== "noun" && /^\p{Lu}/u.test(yazim)) return sozcuk === yazim;
    // İsimler büyük harfle yazılır: "Versuche" isim, "versuche" fiil. Cümle başında ikisi de olabilir.
    const buyuk = /^\p{Lu}/u.test(sozcuk);
    if (!bas && buyuk !== (t === "noun")) return false;
  }
  const s = dil === "ar" ? iskelet(sozcuk) : dil === "ru" ? vurgusuz(sozcuk).toLowerCase() : sozcuk.toLowerCase();
  if (s === lemma) return true;
  // Listede kendisi de bir kelime olan biçim ("para", "nada", "esta") yalnız o kelimeye bağlanır.
  if (lemmalar.has(s)) return false;
  // Almanca belirleyici/zamir çekimi ("meine", "diesen") fiile ("meinen") bağlanmaz.
  if (dil === "de" && t !== "determiner" && t !== "pronoun" && belirleyiciBicimleri.has(s)) return false;
  // Fransızca: listedeki bir ismin çoğulu ("téléphones", "excuses") fiile bağlanmaz.
  if (dil === "fr" && t === "verb" && /[sx]$/.test(s) && lemmalar.has(s.slice(0, -1))) return false;
  // İtalyanca: listedeki bir isim/sıfatın çoğulu ("voli", "tratti") fiile bağlanmaz.
  if (dil === "it" && t === "verb" && /[ie]$/.test(s) && ["o", "a", "e"].some((v) => lemmalar.has(s.slice(0, -1) + v)))
    return false;
  if (dil === "ar") return arapcaEslesir(lemma, s, yazim);
  if (dil === "ru") return ruscaEslesir(lemma, t, s);
  const eslestirici =
    dil === "de"
      ? almancaEslesir
      : dil === "fr"
        ? fransizcaEslesir
        : dil === "it"
          ? italyancaEslesir
          : ispanyolcaEslesir;
  return eslestirici(lemma, t, s);
}

/**
 * Arapça: kelimenin listedeki biçimleri (sözlük biçimi, "Çoğul", fiilde "Muzari" ve onun şahıs ön ekleri)
 * ile önek (و ف ب ل ك س ال) ve sonek (zamir, çoğul, ة → ت) ayrıştırılarak eşleşir. Harekeler yok sayılır.
 */
const arapcaBicimler = new Map<string, string[]>();
const AR_ONEK = /^(?:[وف]?(?:[بلكس]?(?:ال)?|لل))/;
const AR_SONEK = [
  "",
  "ه",
  "ها",
  "هم",
  "هما",
  "هن",
  "ك",
  "كم",
  "كما",
  "كن",
  "ي",
  "ني",
  "نا",
  "ات",
  "ون",
  "ين",
  "ان",
  "وا",
  "ت",
  "تم",
  "تما",
  "ن",
];

function arapcaEslesir(lemma: string, s: string, yazim: string): boolean {
  if (lemma.replace(/[\u0651\u0653-\u0655]/g, "").length < 3) return false;
  const adaylar = new Set([lemma, ...(arapcaBicimler.get(yazim) ?? [])]);
  // Önek: en uzundan kısaya, kalan en az 2 harf olmalı.
  const onekli = s.match(AR_ONEK)?.[0] ?? "";
  const govdeler = new Set<string>();
  for (let i = onekli.length; i >= 0; i--)
    if (s.length - i >= 2) {
      govdeler.add(s.slice(i));
      // Güneş harfi: "الشَّمْس" → ال + şeddeli ش; şedde sözlük biçiminde yok.
      govdeler.add(s.slice(i).replace(/^(.)\u0651/u, "$1"));
    }
  for (const g of govdeler)
    for (const ek of AR_SONEK) {
      if (!g.endsWith(ek)) continue;
      const kok = g.slice(0, g.length - ek.length);
      for (const a of adaylar) {
        if (kok === a) return true;
        // Tâ merbûta ek alınca ت olur ("مدرسة" + "ي" → "مدرستي"); çoğulda düşer ("مدرسة" → "مدارس" değil, "-ات").
        if (a.endsWith("ة") && (kok === `${a.slice(0, -1)}ت` || (ek === "ات" && kok === a.slice(0, -1)))) return true;
      }
    }
  return false;
}

/** Fransızca: isim/sıfat çoğul ve dişil biçimleri, üç fiil grubunun düzenli çekimi. */
const FR_FIIL: Record<string, string[]> = {
  er: "e es ent ons ez é ée és ées er ais ait aient ions iez ai as a âmes èrent erai eras era erons erez eront erais erait erions eriez eraient ant".split(
    " ",
  ),
  ir: "is it issons issez issent i ie ies ir issais issait issaient issions issiez irai iras ira irons irez iront irais irait irions iriez iraient issant isse isses".split(
    " ",
  ),
  re: "s ons ez ent u ue us ues re ais ait aient ions iez rai ras ra rons rez ront rais rait raient ant e es".split(
    " ",
  ),
};

function fransizcaEslesir(lemma: string, t: Tur, s: string): boolean {
  if (lemma.length < 3) return false;
  if (t === "noun")
    return (
      s === `${lemma}s` ||
      (/(eau|au|eu)$/.test(lemma) && s === `${lemma}x`) ||
      (lemma.endsWith("al") && s === `${lemma.slice(0, -2)}aux`)
    );
  if (t === "adjective") {
    const b = [`${lemma}s`];
    if (!lemma.endsWith("e")) b.push(`${lemma}e`, `${lemma}es`);
    const ek: [RegExp, string[]][] = [
      [/eux$/, ["euse", "euses"]],
      [/if$/, ["ive", "ives", "ifs"]],
      [/el$/, ["elle", "elles"]],
      [/en$/, ["enne", "ennes"]],
      [/on$/, ["onne", "onnes"]],
      [/al$/, ["aux"]],
      [/er$/, ["ère", "ères"]],
      [/eau$/, ["eaux"]],
    ];
    for (const [r, l] of ek) if (r.test(lemma)) b.push(...l.map((x) => lemma.replace(r, "") + x));
    return b.includes(s);
  }
  if (t === "verb") {
    const m = /^(.{2,})(er|ir|re)$/.exec(lemma);
    if (!m) return false;
    const [, govde, grup] = m as unknown as [string, string, string];
    return s.startsWith(govde) && FR_FIIL[grup]!.includes(s.slice(govde.length));
  }
  return false;
}

/** İtalyanca: isim/sıfat çoğul ve dişil biçimleri, üç fiil grubunun düzenli çekimi, zamir ekli mastar. */
const IT_FIIL: Record<string, string[]> = {
  are: "o i a iamo ate ano ato ata ati ate avo avi ava avamo avate avano ai asti ò ammo aste arono erò erai erà eremo erete eranno erei eresti erebbe eremmo ereste erebbero ino iate assi asse assimo assero are ando ante".split(
    " ",
  ),
  ere: "o i e iamo ete ono uto uta uti ute evo evi eva evamo evate evano ei esti é emmo este erono erò erai erà eremo erete eranno erei eresti erebbe eremmo ereste erebbero a ano iate essi esse essimo essero ere endo ente".split(
    " ",
  ),
  ire: "o i e iamo ite ono ito ita iti ite ivo ivi iva ivamo ivate ivano ii isti ì immo iste irono irò irai irà iremo irete iranno irei iresti irebbe iremmo ireste irebbero a ano iate issi isse issimo issero ire endo ente isco isci isce iscono isca iscano".split(
    " ",
  ),
};
const IT_ZAMIR = /^(?:mi|ti|si|ci|vi|lo|la|li|le|ne|gli|glie)+$/;

function italyancaEslesir(lemma: string, t: Tur, s: string): boolean {
  if (lemma.length < 3) return false;
  if (t === "noun" || t === "adjective") {
    const b: string[] = [];
    const kok = lemma.slice(0, -1);
    if (/[cg]o$/.test(lemma)) b.push(`${kok}hi`, `${kok}i`);
    if (/[cg]a$/.test(lemma)) b.push(`${kok}he`);
    if (lemma.endsWith("io")) b.push(kok);
    if (lemma.endsWith("o")) b.push(`${kok}i`, ...(t === "adjective" ? [`${kok}a`, `${kok}e`] : []));
    if (lemma.endsWith("a")) b.push(`${kok}e`, ...(t === "adjective" ? [`${kok}i`] : []));
    if (lemma.endsWith("e")) b.push(`${kok}i`);
    if (/[cg]o$/.test(lemma) && t === "adjective") b.push(`${kok}a`, `${kok}he`);
    return b.includes(s);
  }
  if (t === "verb") {
    // Dönüşlü fiil: "abituarsi" → "abituare".
    const m = /^(.{3,})(are|ere|ire)$/.exec(lemma.replace(/rsi$/, "re"));
    if (!m) return false;
    const [, govde, grup] = m as unknown as [string, string, string];
    if (!s.startsWith(govde)) return false;
    const ek = s.slice(govde.length);
    if (IT_FIIL[grup]!.includes(ek)) return true;
    // Zamir ekli mastar/ulaç: "abituarmi", "dicendolo".
    const z = new RegExp(`^(${grup.slice(0, -1)}|ando|endo)(.+)$`).exec(ek);
    return !!z && IT_ZAMIR.test(z[2]!);
  }
  return false;
}

function ispanyolcaEslesir(lemma: string, t: Tur, s: string): boolean {
  if (t === "noun") return s === `${lemma}s` || s === `${lemma}es`;
  if (t === "adjective") {
    const govde = /o$/.test(lemma) ? lemma.slice(0, -1) : null;
    return [`${lemma}s`, `${lemma}es`, ...(govde ? [`${govde}a`, `${govde}as`, `${govde}os`] : [])].includes(s);
  }
  if (t === "verb") {
    const m = /^(.{2,})(ar|er|ir)$/.exec(lemma);
    if (!m) return false;
    const [, govde, sinif] = m as unknown as [string, string, string];
    if (!s.startsWith(govde)) return false;
    const ek = s.slice(govde.length);
    if (FIIL_EKLERI[sinif]!.includes(ek)) return true;
    // Zamir eki almış mastar/ulaç: "llamarte", "haciéndolo" değil ama "haciendolo" gibi düz yazımlar.
    const z = /^(ar|er|ir|ando|iendo)(.+)$/.exec(ek);
    return !!z && ZAMIR_EKI.test(z[2]!);
  }
  return false;
}

/**
 * Rusça: isim/sıfat hâl ve çoğul ekleri, fiilde mastar gövdesi + şimdiki/geçmiş zaman ve emir ekleri
 * (dönüşlü -ся/-сь dahil). Düzensiz biçimler (пишу́, иду́, меня́) yalnız listedeki hâliyle eşleşir.
 */
const RU_ISIM = "а я е ы и у ю ой ей ою ею ом ем ём ам ям ами ями ах ях ов ев ь ью".split(" ");
const RU_SIFAT = "ый ий ой ая яя ое ее ые ие ого его ому ему ым им ом ем ую юю ых их ыми ими ей а о ы и".split(" ");
const RU_FIIL_A = "ть л ла ло ли й йте ю ет ешь ем ете ют ёт ёшь ём ёте в вши ющий ющая ющие вший".split(" ");
const RU_FIIL_B = "ю ешь ет ем ете ют ёшь ёт ём ёте ишь ит им ите ят я и ащий ящий ящая".split(" ");
/**
 * Listedeki isim ve sıfatların çekimli biçimleri: fiile ("рабо́ту" ≠ "рабо́тать") ve öbür türe
 * ("дру́га" isim ≠ "друго́й" sıfat) bağlanmaz.
 */
const ruIsimBicimleri = new Set<string>();
const ruSifatBicimleri = new Set<string>();
const ruGovde = (lemma: string, t: Tur): string | undefined => {
  if (t === "adjective") return /(ый|ий|ой)$/.test(lemma) ? lemma.slice(0, -2) : undefined;
  if (t === "noun") return /[аяоеьйы]$/.test(lemma) ? lemma.slice(0, -1) : lemma;
  return undefined;
};

function ruscaEslesir(lemma: string, t: Tur, s: string): boolean {
  if (lemma.length < 3) return false;
  if (t === "noun" || t === "adjective") {
    const g = ruGovde(lemma, t);
    if (!g || g.length < 2) return false;
    if ((t === "noun" ? ruSifatBicimleri : ruIsimBicimleri).has(s)) return false;
    return s.startsWith(g) && (t === "noun" ? RU_ISIM : RU_SIFAT).includes(s.slice(g.length));
  }
  if (t === "verb") {
    if (ruIsimBicimleri.has(s) || ruSifatBicimleri.has(s)) return false;
    // Dönüşlü: "занима́ться" → "занима́ть" + "ся"; cümlede "занима́юсь".
    const donuslu = /(ся|сь)$/.test(lemma);
    const l = donuslu ? lemma.slice(0, -2) : lemma;
    let w = s;
    if (donuslu) {
      if (!/(ся|сь)$/.test(s)) return false;
      w = s.slice(0, -2);
    }
    const m = /^(.{2,})(ть|ти|чь)$/.exec(l);
    if (!m) return false;
    const a = m[1]!; // чита / говори
    const b = /[аеиоуяыэю]$/.test(a) ? a.slice(0, -1) : a; // чит / говор
    if (w.startsWith(a) && RU_FIIL_A.includes(w.slice(a.length))) return true;
    return b.length >= 3 && w.startsWith(b) && RU_FIIL_B.includes(w.slice(b.length));
  }
  return false;
}

/** Almanca: isim çoğul/hâl ekleri, sıfat çekim ve derece ekleri, düzenli fiil çekimi (ayrılan ön ekli ortaç dahil). */
const DE_ISIM = ["e", "en", "n", "er", "ern", "s", "es", "nen"];
const DE_SIFAT = [
  "e",
  "en",
  "er",
  "es",
  "em",
  "er",
  "ere",
  "eren",
  "erer",
  "eres",
  "erem",
  "ste",
  "sten",
  "ster",
  "stes",
  "stem",
  "st",
];
const DE_FIIL = [
  "e",
  "st",
  "t",
  "en",
  "n",
  "et",
  "est",
  "te",
  "test",
  "ten",
  "tet",
  "end",
  "ete",
  "eten",
  "etest",
  "etet",
];
const DE_ON_EK =
  /^(ab|an|auf|aus|bei|ein|fest|fort|her|hin|los|mit|nach|vor|weg|weiter|zu|zurück|zusammen|um|durch|über|unter)(.{3,})$/;

function almancaEslesir(lemma: string, t: Tur, s: string): boolean {
  if (lemma.length < 3) return false;
  const ekli = (govde: string, ekler: string[]) => s.startsWith(govde) && ekler.includes(s.slice(govde.length));
  if (t === "noun") return ekli(lemma, DE_ISIM) || (lemma.endsWith("e") && ekli(lemma, ["n", "s"]));
  if (t === "adjective") return ekli(lemma, DE_SIFAT) || (lemma.endsWith("e") && ekli(lemma.slice(0, -1), DE_SIFAT));
  if (t === "verb") {
    const m = /^(.{2,}?)(e?n)$/.exec(lemma);
    if (!m) return false;
    const govde = m[1]!;
    if (ekli(govde, DE_FIIL)) return true;
    // Ortaç ve "zu"lu mastar: "gemacht", "abgeholt", "abzuholen".
    if (s === `ge${govde}t` || s === `ge${govde}et`) return true;
    const o = DE_ON_EK.exec(lemma);
    if (o) {
      const [, onEk, kalan] = o as unknown as [string, string, string];
      const g2 = kalan.replace(/e?n$/, "");
      return s === `${onEk}ge${g2}t` || s === `${onEk}ge${g2}et` || s === `${onEk}zu${kalan}`;
    }
  }
  return false;
}

/** Almanca belirleyici ve zamirlerin çekimli biçimleri ("mein" → "meine", "meinen", "meinem"...). */
const belirleyiciBicimleri = new Set<string>();

/** Örnek cümlesi "İlk çiçek"te değil, başka bir çiçekte bulunan kelime sayısı (bilgi için). */
let ornekBaskaCicekte = 0;

/** Listedeki bütün sözlük biçimleri (küçük harf, "(se)" olmadan). */
const lemmalar = new Set<string>();

// Seviye adı + grup → çiçek kimliği.
const cicekYeri = new Map<string, { lv: number; k: number }>();
paket.seviyeler.forEach((s, lv) =>
  s.kaliplar.forEach((kalip, k) => cicekYeri.set(`${s.ad} · ${kalip.grup}`, { lv, k })),
);

async function main() {
  const [baslik = [], ...satirlar] = await readSheet(
    readFileSync(resolve(kok, `icerik/kaynak/${dil}/kelimeler.xlsx`)),
    "Kelimeler",
  );
  const b = baslik.map(metin);
  const sutun = (ad: string) => {
    // "Telaffuz (IPA)" gibi açıklamalı başlıklar da kabul.
    const i = b.findIndex((x) => x === ad || x.startsWith(`${ad} (`));
    if (i < 0) sorunlar.push(`kelimeler.xlsx: "${ad}" sütunu yok`);
    return i;
  };
  const [iK, iT, iA, iP, iO, iC] = ["Kelime", "Tür", "Türkçe anlam", "Telaffuz", "Örnek cümle", "İlk çiçek"].map(sutun);
  // İtalyanca ve İspanyolca listede isimlerin artikelli hâli ayrı sütunda ("il libro", "il cugino / la cugina"); kartta o görünür.
  const iArt = dil === "it" || dil === "es" ? b.indexOf("Artikelli hâli") : -1;
  if (sorunlar.length) return bitir();
  // Arapça listede "Çoğul" ve "Muzari" sütunları: kelimenin öbür biçimleri olarak eşleşmede kullanılır.
  const [iCog, iMuz] = [b.indexOf("Çoğul"), b.findIndex((x) => x.startsWith("Muzari"))];
  for (const s of satirlar) {
    if (!metin(s[iK!])) continue;
    const l = lemmaOf(metin(s[iK!]));
    lemmalar.add(l);
    if (dil === "ar") {
      const ek: string[] = [];
      for (const c of iCog >= 0 ? metin(s[iCog]).split(/[،,/]/) : []) if (c.trim()) ek.push(iskelet(c.trim()));
      const muz = iMuz >= 0 ? iskelet(metin(s[iMuz])) : "";
      // Muzari "يبتعد": gövde "بتعد", şahıs ön ekleri ي ت أ ن.
      if (/^[يتن]/.test(muz) && muz.length >= 3)
        ek.push(...["ي", "ت", "\u0627\u0654", "ن"].map((o) => o + muz.slice(1)));
      arapcaBicimler.set(metin(s[iK!]), ek);
    }
    if (dil === "ru")
      for (const t of ["noun", "adjective"] as const)
        if (metin(s[iT!]).includes(t)) {
          const g = ruGovde(l, t);
          if (g && g.length >= 2)
            for (const ek of t === "noun" ? RU_ISIM : RU_SIFAT)
              (t === "noun" ? ruIsimBicimleri : ruSifatBicimleri).add(g + ek);
        }
    if (/determiner|pronoun|article/.test(metin(s[iT!]))) {
      const g = l.replace(/(er|es|e)$/, "");
      if (g.length >= 2) for (const ek of ["", "e", "en", "er", "es", "em"]) belirleyiciBicimleri.add(g + ek);
    }
  }

  const sozluk: KelimeSozlugu = { surum: 1, kaynakDil: "tr", hedefDil: dil!, kelimeler: {}, cicekler: {} };
  const ekle = (cicek: string, id: string, yaprak: number, yuzey?: string) => {
    const liste = (sozluk.cicekler[cicek] ??= []);
    if (!liste.some(([x]) => x === id)) liste.push(yuzey ? [id, yaprak, yuzey] : [id, yaprak]);
  };

  satirlar.forEach((s, i) => {
    const yer = `kelimeler.xlsx satır ${i + 2}`;
    const yazim = metin(s[iK!]);
    if (!yazim) return;
    const lemma = lemmaOf(yazim);
    // Almanca büyük harf ayırt eder ("Sie" siz, "sie" o); öbür dillerde kimlik küçük harfle.
    // Rusça kimlik vurgusuz: "ru:работа" (vurgu işareti yalnız görünen biçimde).
    const id = `${dil}:${dil === "de" ? yazim : dil === "ru" ? vurgusuz(yazim).toLowerCase() : yazim.toLowerCase()}`;
    const turler = metin(s[iT!])
      .replace(/\(.*?\)/g, "")
      .split(/[,;/]/)
      .map((x) => tur(x))
      .filter((x): x is Tur => !!x);
    if (!turler.length) return void sorunlar.push(`${yer}: tür "${metin(s[iT!])}" tanınmadı`);
    const anlam = metin(s[iA!]);
    const ipa = metin(s[iP!]);
    const onceki = sozluk.kelimeler[id];
    if (onceki) {
      // Aynı yazım farklı türle iki kez ("der": artikel ve zamir; "ihr"/"Ihr"): tek kartta birleşir.
      // Aynı tür iki kez (Arapça "سِنّ": "yaş; diş" ve "diş") yalnız Arapçada kabul: anlamlar tekrarsız birleşir.
      const ayniTur = onceki.t.some((x) => turler.includes(x));
      if (ayniTur && dil !== "ar") return void sorunlar.push(`${yer}: "${yazim}" iki kez var`);
      if (ayniTur) uyarilar.push(`${yer}: "${yazim}" iki kez var, tek kartta birleştirildi`);
      onceki.t.push(...turler.filter((x) => !onceki.t.includes(x)));
      const parcalar = [onceki.a?.tr, anlam].flatMap((x) => (x && x !== "-" ? x.split(/;\s*/) : []));
      const a = [...new Set(parcalar)].join("; ");
      if (a) onceki.a = { tr: a };
    } else
      sozluk.kelimeler[id] = {
        w: (iArt >= 0 && metin(s[iArt])) || yazim,
        t: turler,
        ...(ipa ? { ipa } : {}),
        ...(anlam ? { a: { tr: anlam } } : {}),
      };

    // İlk çiçek: kesin bağ. Örnek cümle o çiçekte değilse (Fransızca listede örnek başka bir çiçekten
    // seçilmiş olabilir) bütün içerikte aranır; kelime örneğin çiçeğine kesin bağlanır.
    const ilkYer = cicekYeri.get(metin(s[iC!]));
    if (!ilkYer) return void sorunlar.push(`${yer}: ilk çiçek "${metin(s[iC!])}" içerikte yok`);
    const ornek = sade(metin(s[iO!]));
    const ornekte = ({ lv, k }: { lv: number; k: number }) =>
      paket.seviyeler[lv]!.kaliplar[k]!.ogeler.findIndex(
        (o) => sade(tamCumle(paket.seviyeler[lv]!.kaliplar[k]!, o)) === ornek,
      );
    let ilk = ilkYer;
    let yaprak = ornekte(ilk);
    if (yaprak < 0) {
      const bulunan = [...cicekYeri.values()].find((c) => ornekte(c) >= 0);
      if (!bulunan) return void sorunlar.push(`${yer}: örnek cümle "${metin(s[iO!])}" içerikte yok`);
      ilk = bulunan;
      yaprak = ornekte(ilk);
      ornekBaskaCicekte++;
    }
    const kalip = paket.seviyeler[ilk.lv]!.kaliplar[ilk.k]!;
    const bul = (cumle: string) => sozcukler(cumle).find((w, i) => eslesir(lemma, turler[0]!, w, yazim, i === 0));
    ekle(cicekKimligi(ilk.lv, ilk.k), id, yaprak, bul(tamCumle(kalip, kalip.ogeler[yaprak]!)));

    // Öbür çiçekler: kelimenin (ya da yakın çekiminin) geçtiği her çiçek.
    paket.seviyeler.forEach((sv, lv) =>
      sv.kaliplar.forEach((kp, k) => {
        if (lv === ilk.lv && k === ilk.k) return;
        for (const [yi, o] of kp.ogeler.entries()) {
          const y = bul(tamCumle(kp, o));
          if (y) return ekle(cicekKimligi(lv, k), id, yi, y);
        }
      }),
    );
  });
  bitir(sozluk);
}

function bitir(sozluk?: KelimeSozlugu) {
  if (sorunlar.length || !sozluk) {
    console.error(`${sorunlar.length} sorun bulundu, dosya yazılmadı:\n${sorunlar.join("\n")}`);
    process.exit(1);
  }
  KelimeSozluguSema.parse(sozluk);
  writeFileSync(hedef, `${JSON.stringify(sozluk)}\n`);
  const n = Object.keys(sozluk.kelimeler).length;
  const bag = Object.values(sozluk.cicekler).reduce((t, l) => t + l.length, 0);
  if (uyarilar.length) console.log(`Uyarı:\n${uyarilar.join("\n")}`);
  if (ornekBaskaCicekte)
    console.log(`${ornekBaskaCicekte} kelimenin örnek cümlesi "İlk çiçek"te değil, başka çiçekte bulundu.`);
  console.log(`${n} kelime, ${Object.keys(sozluk.cicekler).length} çiçekte ${bag} bağ → ${hedef}`);
}

void main();
