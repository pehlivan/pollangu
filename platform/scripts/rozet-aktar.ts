/**
 * Rozet kitaplığından (icerik/kaynak/pollangu-rozetler.js, tasarım dosyası) katalog ve görselleri üretir:
 * - src/lib/rozet/katalog.json: BADGES ve MONTH_THEMES (görselsiz)
 * - public/img/rozet/<anahtar>.svg ve <anahtar>-kilitli.svg (seviye kademeleri: seviye-tohum-2.svg)
 * Görseller kitaplığın kendi getBadgeSvg işleviyle üretilir; görünüm birebir aynıdır.
 * Kullanım: npm run rozet:aktar (kaynak dosya değişince).
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
type Kitaplik = {
  BADGES: { id: string; stages?: unknown[]; icon?: unknown }[];
  MONTH_THEMES: unknown[];
  getBadgeSvg: (id: string, o?: { locked?: boolean }) => string;
};
const k = require("../icerik/kaynak/pollangu-rozetler.js") as Kitaplik;

const katalog = {
  BADGES: k.BADGES.map((b) => {
    const o: Record<string, unknown> = { ...b };
    delete o.icon; // görseller ayrı SVG dosyası olarak yazılır
    return o;
  }),
  MONTH_THEMES: k.MONTH_THEMES,
};
writeFileSync(resolve(import.meta.dirname, "../src/lib/rozet/katalog.json"), JSON.stringify(katalog, null, 1) + "\n");

const dizin = resolve(import.meta.dirname, "../public/img/rozet");
mkdirSync(dizin, { recursive: true });
for (const f of readdirSync(dizin)) rmSync(resolve(dizin, f));
let n = 0;
for (const b of k.BADGES) {
  const anahtarlar = b.stages ? b.stages.map((_, i) => `${b.id}@${i + 1}`) : [b.id];
  for (const a of anahtarlar) {
    const ad = a.replace("@", "-");
    const svg = k.getBadgeSvg(a);
    if (!svg) throw new Error(`${a}: görsel yok`);
    writeFileSync(resolve(dizin, `${ad}.svg`), svg);
    writeFileSync(resolve(dizin, `${ad}-kilitli.svg`), k.getBadgeSvg(a, { locked: true }));
    n++;
  }
}
console.log(`${k.BADGES.length} rozet, ${n} görsel (+ kilitli) yazıldı.`);
