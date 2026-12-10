/**
 * Ders içeriğini Excel dosyalarından (icerik/kaynak/<seviye>.xlsx) içerik paketine çevirir: icerik/tr-en.json
 * Kullanım: npm run icerik:aktar
 *
 * Excel düzeni ("Dersler" sayfası): Dil | Seviye | Grup | Kalıp | Kelime | Türkçe cümle | Tam cümle | Alternatif
 * - Grup "Flower NN | Konu" biçimindedir; aynı çiçeğin 8 satırı art arda gelir.
 * - Tam cümle = Kalıp + " " + Kelime olmalıdır (denetlenir).
 * Herhangi bir sorun varsa dosya yazılmaz ve sorunlar satır numarasıyla listelenir.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readSheet } from "read-excel-file/node";
import { DersPaketiSema, type DersPaketi, type Kalip, type Seviye } from "../src/lib/icerik/sema";
import { icerikSorunlari } from "../src/lib/icerik/yardimci";

const SEVIYELER: { dosya: string; ad: string; cef: Seviye["cef"] }[] = [
  { dosya: "tohum", ad: "Tohum", cef: "A1" },
  { dosya: "filiz", ad: "Filiz", cef: "A2" },
  { dosya: "cicek", ad: "Çiçek", cef: "B1" },
  { dosya: "agac", ad: "Ağaç", cef: "B2" },
  { dosya: "orman", ad: "Orman", cef: "C1" },
];
const BASLIK = ["Dil", "Seviye", "Grup", "Kalıp", "Kelime", "Türkçe cümle", "Tam cümle"];
const CICEK_YAPRAK = 8;

const kaynakDizin = resolve(import.meta.dirname, "../icerik/kaynak");
const hedef = resolve(import.meta.dirname, "../icerik/tr-en.json");
const sorunlar: string[] = [];
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());

async function seviyeOku({ dosya, ad, cef }: (typeof SEVIYELER)[number]): Promise<Seviye> {
  const satirlar = await readSheet(readFileSync(resolve(kaynakDizin, `${dosya}.xlsx`)), "Dersler");
  const [baslik = [], ...veri] = satirlar;
  const yer = (i: number) => `${dosya}.xlsx satır ${i + 2}`;
  BASLIK.forEach((b, i) => {
    if (metin(baslik[i]) !== b)
      sorunlar.push(`${dosya}.xlsx: ${i + 1}. sütun "${b}" olmalı, "${metin(baslik[i])}" bulundu`);
  });

  const kaliplar: Kalip[] = [];
  const kapanan = new Set<string>();
  veri.forEach((satir, i) => {
    const [dil, seviye, grup, kalip, kelime, ceviri, tam] = satir.map(metin);
    if (![dil, seviye, grup, kalip, kelime, ceviri, tam].some(Boolean)) return;
    if (!grup || !kalip || !kelime || !ceviri) return void sorunlar.push(`${yer(i)}: boş hücre var`);
    if (dil !== "İngilizce") sorunlar.push(`${yer(i)}: dil "${dil}"`);
    if (seviye !== `${ad} (${cef})`) sorunlar.push(`${yer(i)}: seviye "${seviye}", "${ad} (${cef})" bekleniyordu`);
    if (tam !== `${kalip} ${kelime}`)
      sorunlar.push(`${yer(i)}: tam cümle "${tam}" ≠ kalıp + kelime "${kalip} ${kelime}"`);
    if (!/^Flower \d{2,} \| \S/.test(grup))
      sorunlar.push(`${yer(i)}: grup "${grup}" "Flower NN | Konu" biçiminde değil`);

    let son = kaliplar.at(-1);
    if (son?.grup !== grup) {
      if (kapanan.has(grup)) sorunlar.push(`${yer(i)}: "${grup}" satırları art arda değil`);
      if (son) kapanan.add(son.grup);
      son = { grup, kalip, ogeler: [] };
      kaliplar.push(son);
    } else if (son.kalip !== kalip) sorunlar.push(`${yer(i)}: aynı çiçekte farklı kalıp ("${son.kalip}" / "${kalip}")`);
    son.ogeler.push({ kelime, ceviri });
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
    hedefDil: "en",
    seviyeler: await Promise.all(SEVIYELER.map(seviyeOku)),
  };
  const dogru = DersPaketiSema.parse(paket);
  sorunlar.push(...icerikSorunlari(dogru).map((s) => `${s.yer}: ${s.mesaj}`));
  if (sorunlar.length) {
    console.error(`${sorunlar.length} sorun bulundu, dosya yazılmadı:\n${sorunlar.join("\n")}`);
    process.exit(1);
  }
  writeFileSync(hedef, JSON.stringify(dogru, null, 1) + "\n");
  console.log(`Yazıldı: ${hedef} (${dogru.seviyeler.map((s) => `${s.ad} ${s.kaliplar.length}`).join(", ")})`);
}

void main();
