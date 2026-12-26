/**
 * Ana dili İngilizce olanlar için Türkçe kursu (İngilizce → Türkçe) Excel'den pakete çevrilir.
 * Kullanım: npm run icerik:en-tr
 *   icerik/kaynak/en-tr/<seviye>.xlsx  → icerik/en-tr.json
 *   icerik/kaynak/en-tr/kelimeler.xlsx → icerik/kelimeler-en-tr.json (Kelime Bahçem)
 *
 * "Dersler" sayfası: Dil | Seviye | Grup | Kalıp | Kelime | İngilizce cümle | Tam cümle | Birleşim | Alternatif | Not
 * - Birleşim üç türdür ve Tam cümle buna göre denetlenir:
 *     "Kalıp + Kelime": Kalıp + " " + Kelime        ("Bu çok" + "pahalı")
 *     "Kelime + Kalıp": Kelime + " " + Kalıp        ("Bir çay" + "lütfen")
 *     "Kelime ortada":  Kalıp'taki "..." yerine Kelime ("Yakınlarda bir ... var mı" + "eczane")
 *   Pakette üçü de kalıbın "…" boşluğuyla saklanır (kelime sonda: "… lütfen"); birlestir() hepsini kurar,
 *   ilerleme anahtarı (seviye|Grup|tam cümle) Tam cümle sütunuyla aynı çıkar.
 * - Grup "Flower NN | konu" (konu İngilizce); aynı kalıp metni iki Flower'da geçebilir, Grup ayırır.
 * - Alternatif (siz biçimi, daha doğal söyleyiş) yaprağa `alternatif` olarak, doğru cevaptan sonra gösterilir.
 * - "Değişiklikler" sayfasındaki Not (İngilizce kural) kalıba `not` olarak yazılır; "Kalıbın kuralı" kartı.
 * Herhangi bir sorun varsa dosya yazılmaz ve sorunlar satır numarasıyla listelenir.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readSheet } from "read-excel-file/node";
import { DersPaketiSema, type DersPaketi, type Kalip, type Seviye } from "../src/lib/icerik/sema";
import { birlestir, icerikSorunlari, tamCumle } from "../src/lib/icerik/yardimci";
import { cicekKimligi, KelimeSozluguSema, TURLER, type KelimeSozlugu, type Tur } from "../src/lib/kelime/sozluk";
import { kalipKur, turkceKucuk } from "../src/lib/icerik/enTr";

const SEVIYELER: { dosya: string; ad: string; cef: Seviye["cef"] }[] = [
  { dosya: "tohum", ad: "Tohum", cef: "A1" },
  { dosya: "filiz", ad: "Filiz", cef: "A2" },
  { dosya: "cicek", ad: "Çiçek", cef: "B1" },
  { dosya: "agac", ad: "Ağaç", cef: "B2" },
  { dosya: "orman", ad: "Orman", cef: "C1" },
];
const BASLIK = ["Dil", "Seviye", "Grup", "Kalıp", "Kelime", "İngilizce cümle", "Tam cümle", "Birleşim", "Alternatif"];
const CICEK_YAPRAK = 8;
const kok = resolve(import.meta.dirname, "..");
const kaynak = resolve(kok, "icerik/kaynak/en-tr");
const sorunlar: string[] = [];
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());

async function seviyeOku({ dosya, ad, cef }: (typeof SEVIYELER)[number]): Promise<Seviye> {
  const xlsx = readFileSync(resolve(kaynak, `${dosya}.xlsx`));
  const [baslik = [], ...veri] = await readSheet(xlsx, "Dersler");
  const yer = (i: number) => `${dosya}.xlsx satır ${i + 2}`;
  BASLIK.forEach((b, i) => {
    if (metin(baslik[i]) !== b)
      sorunlar.push(`${dosya}.xlsx: ${i + 1}. sütun "${b}" olmalı, "${metin(baslik[i])}" bulundu`);
  });
  // Kural notları: "Değişiklikler" sayfası, Flower → Not (öğrenciye yönelik İngilizce açıklama).
  const [nb = [], ...notSatirlari] = await readSheet(xlsx, "Değişiklikler");
  const iNot = nb.map(metin).indexOf("Not");
  const notlar = new Map(notSatirlari.map((r) => [metin(r[0]), metin(r[iNot])] as const));

  const kaliplar: Kalip[] = [];
  const kapanan = new Set<string>();
  veri.forEach((satir, i) => {
    const [dil, seviye, grup, kalip, kelime, ceviri, tam, birlesim, alternatif] = satir.map(metin);
    if (![dil, seviye, grup, kalip, kelime, ceviri, tam].some(Boolean)) return;
    if (!grup || !kalip || !kelime || !ceviri || !tam) return void sorunlar.push(`${yer(i)}: boş hücre var`);
    if (dil !== "Türkçe") sorunlar.push(`${yer(i)}: dil "${dil}", "Türkçe" bekleniyordu`);
    if (seviye !== `${ad} (${cef})`) sorunlar.push(`${yer(i)}: seviye "${seviye}", "${ad} (${cef})" bekleniyordu`);
    if (!/^Flower \d{2,} \| \S/.test(grup))
      sorunlar.push(`${yer(i)}: grup "${grup}" "Flower NN | konu" biçiminde değil`);
    if (kelime.split(" ").length > 3) sorunlar.push(`${yer(i)}: yaprak "${kelime}" 3 kelimeden uzun`);
    const paketKalibi = kalipKur(kalip, birlesim);
    if (paketKalibi === null)
      return void sorunlar.push(`${yer(i)}: Birleşim "${birlesim}" ya da kalıp "${kalip}" uygun değil`);
    const kurulan = birlestir(paketKalibi, kelime);
    if (kurulan !== tam) sorunlar.push(`${yer(i)}: tam cümle "${tam}" ≠ ${birlesim} "${kurulan}"`);

    let son = kaliplar.at(-1);
    if (son?.grup !== grup) {
      if (kapanan.has(grup)) sorunlar.push(`${yer(i)}: "${grup}" satırları art arda değil`);
      if (son) kapanan.add(son.grup);
      const not = notlar.get(grup);
      if (!not) sorunlar.push(`${yer(i)}: "${grup}" için kural notu yok`);
      son = { grup, kalip: paketKalibi, ogeler: [], ...(not ? { not } : {}) };
      kaliplar.push(son);
    } else if (son.kalip !== paketKalibi)
      sorunlar.push(`${yer(i)}: aynı çiçekte farklı kalıp ("${son.kalip}" / "${paketKalibi}")`);
    son.ogeler.push({ kelime, ceviri, ...(alternatif ? { alternatif } : {}) });
  });

  kaliplar.forEach((k, ki) => {
    if (k.ogeler.length !== CICEK_YAPRAK)
      sorunlar.push(`${dosya}.xlsx "${k.grup}": ${k.ogeler.length} yaprak (8 olmalı)`);
    const no = Number(k.grup.match(/^Flower (\d+)/)?.[1]);
    if (no !== ki + 1) sorunlar.push(`${dosya}.xlsx "${k.grup}": ${ki + 1}. sırada, numarası ${no}`);
  });
  return { ad, cef, kaliplar };
}

/** Listedeki tür adları (İngilizce) sözlük türlerine. */
const TUR_ESI: Record<string, Tur> = {
  postposition: "preposition",
  "question word": "pronoun",
  particle: "adverb",
};
const turBul = (ham: string): Tur | undefined => {
  const t = ham.trim().toLowerCase();
  return (TURLER as readonly string[]).includes(t) ? (t as Tur) : TUR_ESI[t];
};

/** Sondaki ünsüz yumuşaması: kitap → kitabı, ağaç → ağacı, renk → rengi, git(mek) → gidiyor. */
const YUMUSAK: Record<string, string> = { p: "b", ç: "c", t: "d", k: "ğ" };

/** Kısa (2 harfli) gövdeden sonra gelebilecek ekler: "ol" + "du", "ev" + "de", "iş" + "im". */
const KISA_EK =
  /^(?:[dt][ıiuü]|[ıiuü]?yor|m[ae]k|m[ae]z?|[ae]c[ae]|[ae]bil|[ıiuüae]r|[ıiuü]n|[ıiuü]m|s[ıiuüae]|l[ae]r|[dt][ae]|y[ae]|y[ıiuü]|[ae]$|[ıiuü]$|[ae]l[ıi]m|m[ıiuü]ş)/;
/** Düzensiz çekilen zamirler: yalnız bu biçimlerle eşleşir. */
const ZAMIR_BICIMLERI: Record<string, string[]> = {
  ben: ["beni", "bana", "benim", "bende", "benden", "benimle"],
  sen: ["seni", "sana", "senin", "sende", "senden", "seninle"],
  o: [
    "onu",
    "ona",
    "onun",
    "onda",
    "ondan",
    "onunla",
    "onlar",
    "onları",
    "onlara",
    "onların",
    "onlarda",
    "onlardan",
    "onlarla",
  ],
  biz: ["bizi", "bize", "bizim", "bizde", "bizden", "bizimle"],
  siz: ["sizi", "size", "sizin", "sizde", "sizden", "sizinle"],
  bu: ["bunu", "buna", "bunun", "bunda", "bundan", "bunlar", "bunları", "bunlara", "bununla"],
  şu: ["şunu", "şuna", "şunun", "şunda", "şundan", "şunlar", "şunları", "şununla"],
};
/** Şimdiki zamanda ünlüyle biten gövde ünlüsünü yitirir: "yaşa" + "ıyor" → "yaşıyor", "ara" + "ıyor" → "arıyor". */
const YOR = /^[ıiuü]yor/;

/**
 * Türkçe sözcük kelimeye ne kadar uyuyor? 0: uymuyor; büyük değer: daha uzun gövde (en uzun gövde kazanır,
 * "toplantıda" "top"a değil "toplantı"ya bağlanır). Sondan eklemeli dil: sözcük gövdeyle başlar (fiilde
 * -mek/-mak atılır, sondaki ünsüz yumuşayabilir). Gövde en az 3 harf; 2 harfli gövde ("ol", "ev") yalnız
 * bilinen bir ekle; tek harfli ve "mi / mı" gibi ayrı yazılan kelimeler yalnız tam biçimle.
 */
function uyum(lemma: string, tur: Tur, sozcuk: string): number {
  // Ayrı yazılan ekler: "mi / mı / mu / mü" (misin, mıyız), "da / de".
  if (lemma.includes(" / "))
    return lemma.split(" / ").some((b) => sozcuk === b || (sozcuk.startsWith(b) && sozcuk.length <= b.length + 4))
      ? 1000
      : 0;
  if (sozcuk === lemma || ZAMIR_BICIMLERI[lemma]?.includes(sozcuk)) return 1000;
  // Zamirler ve sayılar yalnız tam biçimle (zamir çekimleri yukarıdaki listede): "on" (10) "onu"ya bağlanmaz.
  if (tur === "number" || ((tur === "pronoun" || tur === "determiner") && lemma.length < 4)) return 0;
  const govde = tur === "verb" ? lemma.replace(/m[ea]k$/, "") : lemma;
  const adaylar: [string, number][] = [[govde, govde.length]];
  const son = govde.at(-1)!;
  if (YUMUSAK[son]) adaylar.push([govde.slice(0, -1) + YUMUSAK[son], govde.length]);
  if (govde.endsWith("nk")) adaylar.push([govde.slice(0, -1) + "g", govde.length]);
  let en = 0;
  for (const [g, l] of adaylar) {
    if (!sozcuk.startsWith(g) || sozcuk.length > g.length + 10) continue;
    const kalan = sozcuk.slice(g.length);
    if (l >= 3 || (l === 2 && KISA_EK.test(kalan))) en = Math.max(en, l);
  }
  // Ünlü düşmesi: "fikir" + "i" → "fikri", "şehir" + "de" değil ama "şehri", "isim" → "ismi".
  if (tur === "noun" && /[^aeıioöuü][ıiuü][^aeıioöuü]$/.test(govde)) {
    const g = govde.slice(0, -2) + govde.at(-1);
    if (sozcuk.startsWith(g) && /^[aeıioöuü]/.test(sozcuk.slice(g.length))) en = Math.max(en, govde.length);
  }
  if (tur === "verb" && /[aeıioöuü]$/.test(govde) && govde.length >= 3) {
    const g = govde.slice(0, -1);
    if (sozcuk.startsWith(g) && YOR.test(sozcuk.slice(g.length))) en = Math.max(en, govde.length + 0.5);
  }
  return en;
}

async function sozlukKur(paket: DersPaketi): Promise<KelimeSozlugu> {
  const [b = [], ...satirlar] = await readSheet(readFileSync(resolve(kaynak, "kelimeler.xlsx")), "Kelimeler");
  const sutun = (ad: string) => {
    const i = b.map(metin).indexOf(ad);
    if (i < 0) sorunlar.push(`kelimeler.xlsx: "${ad}" sütunu yok`);
    return i;
  };
  const [iK, iT, iA, iP, iO, iI] = ["Kelime", "Tür", "İngilizce anlam", "Telaffuz", "Örnek cümle", "İlk çiçek"].map(
    sutun,
  );
  const sozluk: KelimeSozlugu = { surum: 1, kaynakDil: "en", hedefDil: "tr", kelimeler: {}, cicekler: {} };
  const liste = satirlar
    .map((r) => r.map(metin))
    .filter((r) => r[iK!])
    .map((r, i) => ({ r, yer: `kelimeler.xlsx satır ${i + 2}` }));
  // Seviye adı + Flower numarası → [seviye, kalıp] indeksi.
  const flowerYeri = new Map<string, [number, number]>();
  paket.seviyeler.forEach((sv, si) => sv.kaliplar.forEach((k, ki) => flowerYeri.set(`${sv.ad}·${k.grup}`, [si, ki])));
  const ekle = (cid: string, kayit: [string, number, string]) => {
    const l = (sozluk.cicekler[cid] ??= []);
    if (!l.some((x) => x[0] === kayit[0])) l.push(kayit);
  };
  const adaylar = liste.flatMap(({ r }) => {
    const t = turBul(r[iT!]!);
    return t ? [{ id: `tr:${turkceKucuk(r[iK!]!)}`, lemma: turkceKucuk(r[iK!]!), tur: t }] : [];
  });
  const enIyiOnbellek = new Map<string, Set<string>>();
  /** Sözcüğe en iyi uyan kelime(ler): en uzun gövde kazanır. */
  const enIyi = (sozcuk: string): Set<string> => {
    let s = enIyiOnbellek.get(sozcuk);
    if (s) return s;
    let en = 0;
    s = new Set();
    for (const a of adaylar) {
      const u = uyum(a.lemma, a.tur, sozcuk);
      if (u > en) [en, s] = [u, new Set([a.id])];
      else if (u && u === en) s.add(a.id);
    }
    // Eşit gövdede fiil kazanır ("ediyorum": etmek, et değil); tam biçim eşleşmesinde ikisi de kalır.
    if (s.size > 1 && en < 1000) {
      const fiiller = adaylar.filter((a) => s!.has(a.id) && a.tur === "verb").map((a) => a.id);
      if (fiiller.length) s = new Set(fiiller);
    }
    enIyiOnbellek.set(sozcuk, s);
    return s;
  };
  for (const { r, yer } of liste) {
    const yazim = r[iK!]!;
    const lemma = turkceKucuk(yazim);
    const tur = turBul(r[iT!]!);
    const anlam = r[iA!];
    if (!tur) sorunlar.push(`${yer}: tür "${r[iT!]}" tanınmadı`);
    if (!anlam) sorunlar.push(`${yer}: İngilizce anlam boş`);
    if (!tur || !anlam) continue;
    const id = `tr:${lemma}`;
    // Aynı yazılışlı iki kelime (yüz = face / hundred) tek kartta birleşir: türler ve anlamlar art arda.
    const onceki = sozluk.kelimeler[id];
    if (onceki) {
      if (onceki.t.includes(tur)) sorunlar.push(`${yer}: "${yazim}" (${tur}) iki kez`);
      onceki.t.push(tur);
      onceki.a = { en: `${onceki.a!.en}; ${anlam}` };
    } else sozluk.kelimeler[id] = { w: yazim, t: [tur], ...(r[iP!] ? { ipa: r[iP!] } : {}), a: { en: anlam } };
    // İlk çiçek: "Filiz · Flower 34 | Comparing"; örnek cümle o çiçekte olmalı.
    const [svAd, grup] = (r[iI!] ?? "").split(" · ");
    const ilk = flowerYeri.get(`${svAd}·${grup}`);
    if (!ilk) {
      sorunlar.push(`${yer}: ilk çiçek "${r[iI!]}" bulunamadı`);
      continue;
    }
    const [si, ki] = ilk;
    const k = paket.seviyeler[si]!.kaliplar[ki]!;
    const oi = k.ogeler.findIndex((o) => tamCumle(k, o) === r[iO!]);
    if (oi < 0) sorunlar.push(`${yer}: örnek cümle "${r[iO!]}" ilk çiçekte yok`);
    // Yaprakta geçen biçim (Kelime Bahçem cümlede vurgular): sözcüğe en iyi uyan kelime bu olmalı.
    const bicim = (cumle: string) => (cumle.match(/\p{L}+/gu) ?? []).find((w) => enIyi(turkceKucuk(w)).has(id));
    const oge = k.ogeler[Math.max(0, oi)]!;
    ekle(cicekKimligi(si, ki), [id, Math.max(0, oi), bicim(tamCumle(k, oge)) ?? yazim]);
    // Öbür çiçekler: kelimenin gövdesiyle başlayan sözcük geçen ilk yaprak.
    paket.seviyeler.forEach((sv, si2) =>
      sv.kaliplar.forEach((k2, ki2) => {
        if (si2 === si && ki2 === ki) return;
        for (const [oi2, o] of k2.ogeler.entries()) {
          const b2 = bicim(tamCumle(k2, o));
          if (b2) return void ekle(cicekKimligi(si2, ki2), [id, oi2, b2]);
        }
      }),
    );
  }
  return KelimeSozluguSema.parse(sozluk);
}

async function main() {
  const paket: DersPaketi = {
    surum: 1,
    kaynakDil: "en",
    hedefDil: "tr",
    seviyeler: await Promise.all(SEVIYELER.map(seviyeOku)),
  };
  const dogru = DersPaketiSema.parse(paket);
  sorunlar.push(...icerikSorunlari(dogru).map((s) => `${s.yer}: ${s.mesaj}`));
  const sozluk = sorunlar.length ? null : await sozlukKur(dogru);
  if (sorunlar.length || !sozluk) {
    console.error(`${sorunlar.length} sorun bulundu, dosya yazılmadı:\n${sorunlar.slice(0, 80).join("\n")}`);
    process.exit(1);
  }
  writeFileSync(resolve(kok, "icerik/en-tr.json"), JSON.stringify(dogru, null, 1) + "\n");
  writeFileSync(resolve(kok, "icerik/kelimeler-en-tr.json"), JSON.stringify(sozluk) + "\n");
  const bag = Object.values(sozluk.cicekler).reduce((t, l) => t + l.length, 0);
  console.log(
    `Yazıldı: icerik/en-tr.json (${dogru.seviyeler.map((s) => `${s.ad} ${s.kaliplar.length}`).join(", ")}), ` +
      `icerik/kelimeler-en-tr.json (${Object.keys(sozluk.kelimeler).length} kelime, ${bag} çiçek bağı)`,
  );
}

void main();
