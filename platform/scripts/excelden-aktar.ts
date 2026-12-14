/**
 * Ders içeriğini Excel dosyalarından içerik paketine çevirir.
 * Kullanım: npm run icerik:aktar            (İngilizce: icerik/kaynak/<seviye>.xlsx → icerik/tr-en.json)
 *           npm run icerik:dil -- es        (İspanyolca: icerik/kaynak/es/<seviye>.xlsx → icerik/tr-es.json,
 *                                            ardından Kelime Bahçem sözlüğü, bkz. scripts/kelime-liste.ts)
 *
 * Excel düzeni ("Dersler" sayfası): Dil | Seviye | Grup | Kalıp | Kelime | Türkçe cümle | Tam cümle | Alternatif | Not
 * - Grup "Flower NN | Konu" biçimindedir; aynı çiçeğin 8 satırı art arda gelir.
 * - Tam cümle = Kalıp + " " + Kelime olmalıdır (denetlenir). Kalıpta "…" varsa kelimenin parçaları boşluklara
 *   yerleşir (Almanca). Almanca'da kurulamayan cümleler yaprağa `tam` olarak yazılır. Soru ve ünlem cümlelerinde sondaki "?"/"!"
 *   yalnız Tam cümle'de olabilir ("¿Estás" + "bien" → "¿Estás bien?"); o zaman işaret yaprağa eklenir.
 * - "Alternatif" ve "Not" (editör notu) öğrenciye gösterilmez, pakete girmez.
 * Herhangi bir sorun varsa dosya yazılmaz ve sorunlar satır numarasıyla listelenir.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readSheet } from "read-excel-file/node";
import { DersPaketiSema, type DersPaketi, type Kalip, type Seviye } from "../src/lib/icerik/sema";
import { birlestir, icerikSorunlari } from "../src/lib/icerik/yardimci";
import { tanismaVerisiEkle } from "./tanisma-verisi";

const SEVIYELER: { dosya: string; ad: string; cef: Seviye["cef"] }[] = [
  { dosya: "tohum", ad: "Tohum", cef: "A1" },
  { dosya: "filiz", ad: "Filiz", cef: "A2" },
  { dosya: "cicek", ad: "Çiçek", cef: "B1" },
  { dosya: "agac", ad: "Ağaç", cef: "B2" },
  { dosya: "orman", ad: "Orman", cef: "C1" },
];
const BASLIK = ["Dil", "Seviye", "Grup", "Kalıp", "Kelime", "Türkçe cümle", "Tam cümle"];
const CICEK_YAPRAK = 8;

/** Hedef dil kodu → Excel'deki "Dil" değeri. Kaynak dosyalar İngilizce dışında `icerik/kaynak/<kod>/` altında. */
const DILLER: Record<string, string> = {
  en: "İngilizce",
  es: "İspanyolca",
  de: "Almanca",
  fr: "Fransızca",
  it: "İtalyanca",
  ar: "Arapça",
  ru: "Rusça",
};
const hedefDil = process.argv[2] ?? "en";
const dilAdi = DILLER[hedefDil];
if (!dilAdi) {
  console.error(`Bilinmeyen dil "${hedefDil}". Bilinenler: ${Object.keys(DILLER).join(", ")}`);
  process.exit(1);
}
const kaynakDizin = resolve(import.meta.dirname, "../icerik/kaynak", hedefDil === "en" ? "" : hedefDil);
const hedef = resolve(import.meta.dirname, `../icerik/tr-${hedefDil}.json`);
const sorunlar: string[] = [];
/**
 * Kalıp + kelimeden kurulamayan cümleler (Almanca söz dizimi: "Hör auf" + "mich anzustarren" →
 * "Hör auf, mich anzustarren") yaprağa `tam` olarak yazılır. İngilizce/İspanyolca'da bu bir hatadır.
 */
const izinliOzel = hedefDil === "de" || hedefDil === "ar";
let ozelSayisi = 0;
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());

async function seviyeOku({ dosya, ad, cef }: (typeof SEVIYELER)[number]): Promise<Seviye> {
  const satirlar = await readSheet(readFileSync(resolve(kaynakDizin, `${dosya}.xlsx`)), "Dersler");
  const [baslik = [], ...veri] = satirlar;
  const yer = (i: number) => `${dosya}.xlsx satır ${i + 2}`;
  BASLIK.forEach((b, i) => {
    if (metin(baslik[i]) !== b)
      sorunlar.push(`${dosya}.xlsx: ${i + 1}. sütun "${b}" olmalı, "${metin(baslik[i])}" bulundu`);
  });

  // Arapça (ve Rusça): "Okunuş" sütunu, tam cümlenin Türk harfleriyle okunuşu; yaprağa yazılır.
  const iOkunus = baslik.map(metin).indexOf("Okunuş");
  const kaliplar: Kalip[] = [];
  const kapanan = new Set<string>();
  veri.forEach((satir, i) => {
    // eslint-disable-next-line prefer-const
    let [dil, seviye, grup, kalip, kelime, ceviri, tam] = satir.map(metin);
    if (![dil, seviye, grup, kalip, kelime, ceviri, tam].some(Boolean)) return;
    if (!grup || !kalip || !kelime || !ceviri) return void sorunlar.push(`${yer(i)}: boş hücre var`);
    if (dil !== dilAdi) sorunlar.push(`${yer(i)}: dil "${dil}", "${dilAdi}" bekleniyordu`);
    if (seviye !== `${ad} (${cef})`) sorunlar.push(`${yer(i)}: seviye "${seviye}", "${ad} (${cef})" bekleniyordu`);
    // Almanca kalıplarda "…" boşluk olabilir ("Ich … gern" + "lese … Bücher"); bkz. birlestir().
    const kurulan = birlestir(kalip, kelime);
    const isaret = tam.startsWith(kurulan) ? tam.slice(kurulan.length) : null;
    let ozel: string | undefined;
    // Fransızca yazımda işaretten önce boşluk olur ("continuer ?").
    if (isaret && /^ ?[?!؟]$/.test(isaret) && (!kalip.includes("…") || kalip.endsWith("…"))) kelime += isaret;
    else if (tam !== kurulan) {
      if (!izinliOzel) sorunlar.push(`${yer(i)}: tam cümle "${tam}" ≠ kalıp + kelime "${kurulan}"`);
      else {
        ozel = tam;
        ozelSayisi++;
      }
    }
    if (!/^Flower \d{2,} \| \S/.test(grup))
      sorunlar.push(`${yer(i)}: grup "${grup}" "Flower NN | Konu" biçiminde değil`);

    let son = kaliplar.at(-1);
    if (son?.grup !== grup) {
      if (kapanan.has(grup)) sorunlar.push(`${yer(i)}: "${grup}" satırları art arda değil`);
      if (son) kapanan.add(son.grup);
      son = { grup, kalip, ogeler: [] };
      kaliplar.push(son);
    } else if (son.kalip !== kalip) sorunlar.push(`${yer(i)}: aynı çiçekte farklı kalıp ("${son.kalip}" / "${kalip}")`);
    const okunus = iOkunus >= 0 ? metin(satir[iOkunus]) : "";
    if (iOkunus >= 0 && !okunus) sorunlar.push(`${yer(i)}: okunuş boş`);
    son.ogeler.push({ kelime, ceviri, ...(ozel ? { tam: ozel } : {}), ...(okunus ? { okunus } : {}) });
  });

  kaliplar.forEach((k, ki) => {
    if (k.ogeler.length !== CICEK_YAPRAK)
      sorunlar.push(`${dosya}.xlsx "${k.grup}": ${k.ogeler.length} yaprak (8 olmalı)`);
    const no = Number(k.grup.match(/^Flower (\d+)/)?.[1]);
    if (no !== ki + 1) sorunlar.push(`${dosya}.xlsx "${k.grup}": ${ki + 1}. sırada, numarası ${no}`);
  });
  return { ad, cef, kaliplar };
}

async function main() {
  const paket: DersPaketi = {
    surum: 1,
    kaynakDil: "tr",
    hedefDil,
    seviyeler: await Promise.all(SEVIYELER.map(seviyeOku)),
  };
  // Rusça/Arapça Tohum: chip okunuşları ve harf damlası ayrı dosyadan (icerik/kaynak/tohum-tanisma.xlsx).
  sorunlar.push(...(await tanismaVerisiEkle(paket.seviyeler[0]!, hedefDil)));
  const dogru = DersPaketiSema.parse(paket);
  sorunlar.push(...icerikSorunlari(dogru).map((s) => `${s.yer}: ${s.mesaj}`));
  if (sorunlar.length) {
    console.error(`${sorunlar.length} sorun bulundu, dosya yazılmadı:\n${sorunlar.join("\n")}`);
    process.exit(1);
  }
  writeFileSync(hedef, JSON.stringify(dogru, null, 1) + "\n");
  console.log(`Yazıldı: ${hedef} (${dogru.seviyeler.map((s) => `${s.ad} ${s.kaliplar.length}`).join(", ")})`);
  if (ozelSayisi) console.log(`${ozelSayisi} yaprakta tam cümle ayrıca saklandı (kalıp + kelimeden kurulamıyor).`);
}

void main();
