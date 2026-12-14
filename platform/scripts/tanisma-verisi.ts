/**
 * Tohum tanışma verisi (Rusça, Arapça): icerik/kaynak/tohum-tanisma.xlsx.
 * - "<Dil> chip okunuşu": Flower | Kalıp | Kalıp okunuşu | Kelime (chip) | Kelime okunuşu | Tam cümle |
 *   Okunuş (dosyadaki) | Türkçe | Kontrol. Her çiçeğin 8 satırı yaprak sırasıyla gelir; "ELLE DOLDUR"
 *   satırlarında okunuş boştur, o yaprakta okunuş gösterilmez.
 * - "<Dil> harf damlası": Flower | Damla 1 | Okunuşu | Damla 2 | Okunuşu | (sıraya kalanlar).
 * Okunuşlar veride olduğu gibi saklanır (Rusça vurgulu ünlü büyük harf); biçim ekranda verilir.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readSheet } from "read-excel-file/node";
import type { Seviye } from "../src/lib/icerik/sema";

const DOSYA = resolve(import.meta.dirname, "../icerik/kaynak/tohum-tanisma.xlsx");
const SAYFA: Record<string, string> = { ru: "Rusça", ar: "Arapça" };
const metin = (v: unknown) => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());

/** Tohum seviyesine okunuş ve harf damlası alanlarını ekler; sorunları döndürür. */
export async function tanismaVerisiEkle(tohum: Seviye, dil: string): Promise<string[]> {
  const ad = SAYFA[dil];
  if (!ad) return [];
  const sorunlar: string[] = [];
  const dosya = readFileSync(DOSYA);
  const [, ...chip] = await readSheet(dosya, `${ad} chip okunuşu`);
  const sirada = new Map<number, number>();
  chip.forEach((satir, i) => {
    const [flower, kalip, kalipOk, , kelimeOk, , tamOk] = satir.map(metin);
    if (!flower) return;
    const no = Number(flower.match(/^Flower (\d+)/)?.[1]);
    const k = tohum.kaliplar[no - 1];
    const j = sirada.get(no) ?? 0;
    sirada.set(no, j + 1);
    const o = k?.ogeler[j];
    const yer = `tohum-tanisma.xlsx ${ad} chip satır ${i + 2}`;
    if (!k || !o) return void sorunlar.push(`${yer}: ${flower} ${j + 1}. yaprak içerikte yok`);
    if (k.kalip !== kalip) sorunlar.push(`${yer}: kalıp "${kalip}" ≠ içerikteki "${k.kalip}"`);
    if (o.okunus && tamOk && o.okunus !== tamOk) sorunlar.push(`${yer}: okunuş "${tamOk}" ≠ içerikteki "${o.okunus}"`);
    if (kalipOk) {
      if (k.kalipOkunus && k.kalipOkunus !== kalipOk) sorunlar.push(`${yer}: kalıp okunuşu çiçekte farklı`);
      k.kalipOkunus = kalipOk;
    }
    if (kelimeOk) o.kelimeOkunus = kelimeOk;
  });

  const [, ...damla] = await readSheet(dosya, `${ad} harf damlası`);
  damla.forEach((satir, i) => {
    const [flower, h1, o1, h2, o2] = satir.map(metin);
    if (!flower) return;
    const k = tohum.kaliplar[Number(flower.match(/^Flower (\d+)/)?.[1]) - 1];
    if (!k) return void sorunlar.push(`tohum-tanisma.xlsx ${ad} harf damlası satır ${i + 2}: ${flower} yok`);
    const d = [...(h1 && o1 ? [{ harf: h1, okunus: o1 }] : []), ...(h2 && o2 ? [{ harf: h2, okunus: o2 }] : [])];
    if (d.length) k.harfDamlasi = d;
  });
  return sorunlar;
}
