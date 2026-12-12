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
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());
/** Karşılaştırma için: küçük harf, noktalama yok (¿ ¡ ? ! , . dahil). */
const sade = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}' ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
const sozcukler = (s: string) => {
  const ham = s.match(/[\p{L}][\p{L}'’-]*/gu) ?? [];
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
  yazim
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
  const s = sozcuk.toLowerCase();
  if (s === lemma) return true;
  // Listede kendisi de bir kelime olan biçim ("para", "nada", "esta") yalnız o kelimeye bağlanır.
  if (lemmalar.has(s)) return false;
  // Almanca belirleyici/zamir çekimi ("meine", "diesen") fiile ("meinen") bağlanmaz.
  if (dil === "de" && t !== "determiner" && t !== "pronoun" && belirleyiciBicimleri.has(s)) return false;
  // Fransızca: listedeki bir ismin çoğulu ("téléphones", "excuses") fiile bağlanmaz.
  if (dil === "fr" && t === "verb" && /[sx]$/.test(s) && lemmalar.has(s.slice(0, -1))) return false;
  return (dil === "de" ? almancaEslesir : dil === "fr" ? fransizcaEslesir : ispanyolcaEslesir)(lemma, t, s);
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
  if (sorunlar.length) return bitir();
  for (const s of satirlar) {
    if (!metin(s[iK!])) continue;
    const l = lemmaOf(metin(s[iK!]));
    lemmalar.add(l);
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
    const id = `${dil}:${dil === "de" ? yazim : yazim.toLowerCase()}`;
    const turler = metin(s[iT!])
      .split(/[,;/]/)
      .map((x) => tur(x))
      .filter((x): x is Tur => !!x);
    if (!turler.length) return void sorunlar.push(`${yer}: tür "${metin(s[iT!])}" tanınmadı`);
    const anlam = metin(s[iA!]);
    const ipa = metin(s[iP!]);
    const onceki = sozluk.kelimeler[id];
    if (onceki) {
      // Aynı yazım farklı türle iki kez ("der": artikel ve zamir; "ihr"/"Ihr"): tek kartta birleşir.
      if (onceki.t.some((x) => turler.includes(x))) return void sorunlar.push(`${yer}: "${yazim}" iki kez var`);
      onceki.t.push(...turler);
      const a = [onceki.a?.tr, anlam].filter((x) => x && x !== "-").join("; ");
      if (a) onceki.a = { tr: a };
    } else
      sozluk.kelimeler[id] = { w: yazim, t: turler, ...(ipa ? { ipa } : {}), ...(anlam ? { a: { tr: anlam } } : {}) };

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
  if (ornekBaskaCicekte)
    console.log(`${ornekBaskaCicekte} kelimenin örnek cümlesi "İlk çiçek"te değil, başka çiçekte bulundu.`);
  console.log(`${n} kelime, ${Object.keys(sozluk.cicekler).length} çiçekte ${bag} bağ → ${hedef}`);
}

void main();
