/**
 * Eski sitedeki js/data.js dosyasını (LV dizisi) yeni içerik biçimine çevirir: icerik/tr-en.json
 * Kullanım: npm run icerik:aktar
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { DersPaketiSema, type DersPaketi, type Kalip } from "../src/lib/icerik/sema";
import { icerikSorunlari } from "../src/lib/icerik/yardimci";

type EskiSeviye = { n: string; cef: string; rows: [string, string, string, string][] };

const kaynak = resolve(import.meta.dirname, "../../js/data.js");
const hedef = resolve(import.meta.dirname, "../icerik/tr-en.json");

const ctx: { LV?: EskiSeviye[] } = {};
vm.runInNewContext(readFileSync(kaynak, "utf8").replace(/^const LV\s*=/m, "LV="), ctx);
if (!ctx.LV) throw new Error("data.js içinde LV bulunamadı");

const paket: DersPaketi = {
  surum: 1,
  kaynakDil: "tr",
  hedefDil: "en",
  seviyeler: ctx.LV.map((sv) => {
    const kaliplar: Kalip[] = [];
    const indeks = new Map<string, Kalip>();
    for (const [grup, kalip, kelime, ceviri] of sv.rows) {
      const id = `${grup}¦${kalip}`;
      let k = indeks.get(id);
      if (!k) {
        k = { grup, kalip, ogeler: [] };
        indeks.set(id, k);
        kaliplar.push(k);
      }
      k.ogeler.push({ kelime, ceviri });
    }
    return { ad: sv.n, cef: sv.cef as DersPaketi["seviyeler"][number]["cef"], kaliplar };
  }),
};

const dogru = DersPaketiSema.parse(paket);
const sorunlar = icerikSorunlari(dogru);
if (sorunlar.length) {
  console.error(sorunlar);
  process.exit(1);
}
writeFileSync(hedef, JSON.stringify(dogru, null, 1) + "\n");
console.log(`Yazıldı: ${hedef} (${dogru.seviyeler.map((s) => `${s.ad} ${s.kaliplar.length}`).join(", ")})`);
