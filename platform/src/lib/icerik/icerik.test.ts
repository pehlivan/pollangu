import { describe, expect, it } from "vitest";
import { PAKETLER } from "./paketler";
import { grupBasligi, icerikSorunlari, ilerlemeAnahtari } from "./yardimci";

const paket = PAKETLER["tr>en"]!;

describe("tr>en içerik paketi", () => {
  it("içerik kurallarına uyar (tekrar eden çiçek/cümle yok)", () => {
    expect(icerikSorunlari(paket)).toEqual([]);
  });
  it("her seviye 90 çiçek × 8 yaprak", () => {
    expect(paket.seviyeler.map((s) => `${s.ad}/${s.cef}`)).toEqual([
      "Tohum/A1",
      "Filiz/A2",
      "Çiçek/B1",
      "Ağaç/B2",
      "Orman/C1",
    ]);
    for (const sv of paket.seviyeler) {
      expect(sv.kaliplar).toHaveLength(90);
      sv.kaliplar.forEach((k, i) => {
        expect(k.grup).toMatch(new RegExp(`^Flower ${String(i + 1).padStart(2, "0")} \\| `));
        expect(k.ogeler).toHaveLength(8);
      });
    }
  });
  it("Türkçe büyük İ İngilizce cümlelere sızmamış", () => {
    const hatali = paket.seviyeler.flatMap((s) =>
      s.kaliplar.flatMap((k) => k.ogeler.map((o) => `${k.kalip} ${o.kelime}`)).filter((c) => /[İıŞşĞğ]/.test(c)),
    );
    expect(hatali).toEqual([]);
  });
});

describe("ilerleme anahtarı", () => {
  it("eski siteyle aynı biçim: seviye|Grup|tam cümle", () => {
    const k = paket.seviyeler[0]!.kaliplar[0]!;
    expect(ilerlemeAnahtari(0, k, k.ogeler[0]!)).toBe("0|Flower 01 | Kendini tanıt|I am a student");
  });
  it("grup başlığı", () => {
    expect(grupBasligi("Flower 01 | Daily routines")).toBe("Daily routines");
    expect(grupBasligi("Simple Present")).toBe("Simple Present");
  });
});
