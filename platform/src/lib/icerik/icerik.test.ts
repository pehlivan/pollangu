import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { PAKETLER } from "./paketler";
import { grupBasligi, icerikSorunlari, ilerlemeAnahtari } from "./yardimci";

const paket = PAKETLER["tr>en"]!;

describe("tr>en içerik paketi", () => {
  it("içerik kurallarına uyar (tekrar eden çiçek/cümle yok)", () => {
    expect(icerikSorunlari(paket)).toEqual([]);
  });
  it("seviye yapısı CLAUDE.md'deki gibi", () => {
    expect(paket.seviyeler.map((s) => `${s.ad}/${s.cef}`)).toEqual([
      "Tohum/A1",
      "Filiz/A2",
      "Çiçek/B1",
      "Ağaç/B2",
      "Orman/C1",
    ]);
    expect(paket.seviyeler[0]!.kaliplar).toHaveLength(17);
    for (const sv of paket.seviyeler.slice(1)) {
      expect(sv.kaliplar).toHaveLength(90);
      for (const k of sv.kaliplar) expect(k.ogeler).toHaveLength(8);
    }
  });
  it("Türkçe büyük İ İngilizce cümlelere sızmamış", () => {
    const hatali = paket.seviyeler.flatMap((s) =>
      s.kaliplar.flatMap((k) => k.ogeler.map((o) => `${k.kalip} ${o.kelime}`)).filter((c) => /[İıŞşĞğ]/.test(c)),
    );
    expect(hatali).toEqual([]);
  });
});

describe("eski siteyle uyumluluk", () => {
  const eskiYol = resolve(import.meta.dirname, "../../../../js/data.js");
  const ctx: { LV?: { rows: [string, string, string, string][] }[] } = {};
  vm.runInNewContext(readFileSync(eskiYol, "utf8").replace(/^const LV\s*=/m, "LV="), ctx);

  it("ilerleme anahtarları eski app.js ile birebir aynı", () => {
    const eski = ctx.LV!.flatMap((L, li) => L.rows.map(([g, c, w]) => `${li}|${g}|${c} ${w}`)).sort();
    const yeni = paket.seviyeler
      .flatMap((s, si) => s.kaliplar.flatMap((k) => k.ogeler.map((o) => ilerlemeAnahtari(si, k, o))))
      .sort();
    expect(yeni).toEqual(eski);
  });
  it("grup başlığı", () => {
    expect(grupBasligi("Flower 01 | Daily routines")).toBe("Daily routines");
    expect(grupBasligi("Simple Present")).toBe("Simple Present");
  });
});
