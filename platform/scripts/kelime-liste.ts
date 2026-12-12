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
const sozcukler = (s: string) => s.match(/[\p{L}][\p{L}'-]*/gu) ?? [];

/** "noun (m)", "verb (modal)" gibi yazımlar da kabul edilir. */
function tur(ham: string): Tur | undefined {
  const t = ham
    .replace(/\(.*?\)/g, "")
    .trim()
    .toLowerCase();
  return (TURLER as readonly string[]).includes(t) ? (t as Tur) : undefined;
}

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
function eslesir(lemma: string, t: Tur, sozcuk: string): boolean {
  const s = sozcuk.toLowerCase();
  if (s === lemma) return true;
  // Listede kendisi de bir kelime olan biçim ("para", "nada", "esta") yalnız o kelimeye bağlanır.
  if (lemmalar.has(s)) return false;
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
    const i = b.indexOf(ad);
    if (i < 0) sorunlar.push(`kelimeler.xlsx: "${ad}" sütunu yok`);
    return i;
  };
  const [iK, iT, iA, iP, iO, iC] = ["Kelime", "Tür", "Türkçe anlam", "Telaffuz", "Örnek cümle", "İlk çiçek"].map(sutun);
  if (sorunlar.length) return bitir();
  for (const s of satirlar)
    if (metin(s[iK!]))
      lemmalar.add(
        metin(s[iK!])
          .replace(/\(se\)$/, "")
          .toLowerCase(),
      );

  const sozluk: KelimeSozlugu = { surum: 1, kaynakDil: "tr", hedefDil: dil!, kelimeler: {}, cicekler: {} };
  const ekle = (cicek: string, id: string, yaprak: number, yuzey?: string) => {
    const liste = (sozluk.cicekler[cicek] ??= []);
    if (!liste.some(([x]) => x === id)) liste.push(yuzey ? [id, yaprak, yuzey] : [id, yaprak]);
  };

  satirlar.forEach((s, i) => {
    const yer = `kelimeler.xlsx satır ${i + 2}`;
    const yazim = metin(s[iK!]);
    if (!yazim) return;
    const lemma = yazim.replace(/\(se\)$/, "");
    const id = `${dil}:${yazim.toLowerCase()}`;
    const turler = metin(s[iT!])
      .split(/[,;/]/)
      .map((x) => tur(x))
      .filter((x): x is Tur => !!x);
    if (!turler.length) return void sorunlar.push(`${yer}: tür "${metin(s[iT!])}" tanınmadı`);
    if (sozluk.kelimeler[id]) return void sorunlar.push(`${yer}: "${yazim}" iki kez var`);
    const anlam = metin(s[iA!]);
    const ipa = metin(s[iP!]);
    sozluk.kelimeler[id] = { w: yazim, t: turler, ...(ipa ? { ipa } : {}), ...(anlam ? { a: { tr: anlam } } : {}) };

    // İlk çiçek: kesin bağ.
    const ilk = cicekYeri.get(metin(s[iC!]));
    if (!ilk) return void sorunlar.push(`${yer}: ilk çiçek "${metin(s[iC!])}" içerikte yok`);
    const kalip = paket.seviyeler[ilk.lv]!.kaliplar[ilk.k]!;
    const ornek = sade(metin(s[iO!]));
    const yaprak = kalip.ogeler.findIndex((o) => sade(tamCumle(kalip, o)) === ornek);
    if (yaprak < 0) return void sorunlar.push(`${yer}: örnek cümle "${metin(s[iO!])}" ilk çiçekte yok`);
    const bul = (cumle: string) => sozcukler(cumle).find((w) => eslesir(lemma.toLowerCase(), turler[0]!, w));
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
  console.log(`${n} kelime, ${Object.keys(sozluk.cicekler).length} çiçekte ${bag} bağ → ${hedef}`);
}

void main();
