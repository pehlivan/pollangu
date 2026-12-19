/**
 * Kalıp sayfalarının kalıcı adreslerini (slug) üretir: icerik/kalip-adresleri-tr-<dil>.json.
 * Var olan adresler korunur; yeni kalıplara adres verilir. Kaynaktan kalkan kalıbın eski adresi
 * `yonlendirmeler`'e boş hedefle düşer: hedefi (yeni slug) elle yaz, yoksa test geçmez.
 *
 *   npm run kalip:adres          # bütün diller
 *   npm run kalip:adres -- en    # yalnız bir dil
 *   npm run kalip:adres -- yds   # YDS kalıpları (icerik/kalip-adresleri-yds.json)
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { DersPaketiSema, type DersPaketi } from "../src/lib/icerik/sema";
import { ydsDogrula, ydsSeviyesi } from "../src/lib/sinav/yds";
import { adresleriGuncelle, type KalipAdresDosyasi } from "../src/lib/tanitim/kaliplar";

const ICERIK = resolve(import.meta.dirname, "../icerik");
const istenen = process.argv[2];
const diller = readdirSync(ICERIK)
  .map((f) => /^tr-([a-z]{2,3})\.json$/.exec(f)?.[1])
  .filter((d): d is string => !!d && (!istenen || d === istenen));

const oku = (yol: string): unknown => JSON.parse(readFileSync(resolve(ICERIK, yol), "utf8"));

function yaz(ad: string, paket: DersPaketi, dosyaAdi: string) {
  const yol = resolve(ICERIK, dosyaAdi);
  const eski: KalipAdresDosyasi | undefined = existsSync(yol) ? JSON.parse(readFileSync(yol, "utf8")) : undefined;
  const { dosya, kaldirilan } = adresleriGuncelle(paket, eski);
  writeFileSync(yol, `${JSON.stringify(dosya, null, 2)}\n`);
  const bos = Object.entries(dosya.yonlendirmeler).filter(([, h]) => !h);
  console.log(`${ad}: ${Object.keys(dosya.adresler).length} kalıp adresi`);
  for (const k of kaldirilan) console.log(`  kaldırıldı: ${k}`);
  for (const [s] of bos) console.log(`  ! yönlendirme hedefi yaz: "${s}"`);
}

for (const dil of diller) yaz(dil, DersPaketiSema.parse(oku(`tr-${dil}.json`)), `kalip-adresleri-tr-${dil}.json`);

if (!istenen || istenen === "yds") {
  const veri = ydsDogrula(oku("yds/flowers.json"), oku("yds/soru-turu.json"));
  yaz("yds", { surum: 1, kaynakDil: "tr", hedefDil: "en", seviyeler: [ydsSeviyesi(veri)] }, "kalip-adresleri-yds.json");
}
