import { describe, expect, it } from "vitest";
import { PAKETLER } from "./paketler";
import { birlestir, grupBasligi, icerikSorunlari, ilerlemeAnahtari, kalipGosterimi, tamCumle } from "./yardimci";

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

describe("boşluklu kalıp (Almanca)", () => {
  it("yaprak parçaları boşluklara sırayla girer", () => {
    expect(birlestir("Ich … gern", "lese … Bücher")).toBe("Ich lese gern Bücher");
    expect(birlestir("Ich … , dass", "glaube")).toBe("Ich glaube, dass");
    expect(birlestir("Was … du", "machst … beruflich")).toBe("Was machst du beruflich");
    expect(birlestir("I am", "hungry")).toBe("I am hungry");
  });
  it("ayrıca yazılmış tam cümle önceliklidir", () => {
    expect(tamCumle({ kalip: "Hör auf" }, { kelime: "mich anzustarren", tam: "Hör auf, mich anzustarren" })).toBe(
      "Hör auf, mich anzustarren",
    );
  });
  it("gösterim: boşluksuz kalıba … eklenir", () => {
    expect(kalipGosterimi("I am")).toBe("I am …");
    expect(kalipGosterimi("Ich … gern")).toBe("Ich … gern");
  });
  it("tr>fr paketi: 5 seviye × 90 çiçek, her yaprak kalıp + kelime, sorunsuz", () => {
    const p = PAKETLER["tr>fr"]!;
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    expect(
      p.seviyeler.every((s) => s.kaliplar.every((k) => k.ogeler.length === 8 && k.ogeler.every((o) => !o.tam))),
    ).toBe(true);
    expect(icerikSorunlari(p)).toEqual([]);
  });
  it("tr>it paketi: 5 seviye × 90 çiçek, her yaprak kalıp + kelime, sorunsuz", () => {
    const p = PAKETLER["tr>it"]!;
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    expect(
      p.seviyeler.every((s) => s.kaliplar.every((k) => k.ogeler.length === 8 && k.ogeler.every((o) => !o.tam))),
    ).toBe(true);
    expect(icerikSorunlari(p)).toEqual([]);
  });
  it("tr>ar paketi: her yaprağın okunuşu var, bitişik yazılan cümle tam cümleden gelir", () => {
    const p = PAKETLER["tr>ar"]!;
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    const ogeler = p.seviyeler.flatMap((s) => s.kaliplar.flatMap((k) => k.ogeler.map((o) => ({ k, o }))));
    expect(ogeler.every(({ o }) => o.okunus)).toBe(true);
    const bitisik = ogeler.find(({ k }) => k.kalip.endsWith("ـ"))!;
    expect(tamCumle(bitisik.k, bitisik.o)).not.toContain("ـ ");
    expect(icerikSorunlari(p)).toEqual([]);
  });
  it("tr>ru paketi: okunuş her yaprakta, vurgu işaretleri korunur, virgülle başlayan yaprak kalıba bitişir", () => {
    const p = PAKETLER["tr>ru"]!;
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    const ogeler = p.seviyeler.flatMap((s) => s.kaliplar.flatMap((k) => k.ogeler.map((o) => ({ k, o }))));
    expect(ogeler.every(({ o }) => o.okunus && !o.tam)).toBe(true);
    expect(ogeler.some(({ o }) => o.kelime.includes("\u0301"))).toBe(true);
    const virgullu = ogeler.find(({ o }) => o.kelime.startsWith(","))!;
    expect(tamCumle(virgullu.k, virgullu.o)).toBe(`${virgullu.k.kalip}${virgullu.o.kelime}`);
    expect(tamCumle(virgullu.k, virgullu.o)).not.toContain(" ,");
    expect(icerikSorunlari(p)).toEqual([]);
  });
  it("tr>de paketi: 5 seviye × 90 çiçek × 8 yaprak, sorunsuz", () => {
    const p = PAKETLER["tr>de"]!;
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    expect(p.seviyeler.every((s) => s.kaliplar.every((k) => k.ogeler.length === 8))).toBe(true);
    expect(icerikSorunlari(p)).toEqual([]);
  });
});
