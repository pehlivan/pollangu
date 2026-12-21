import { describe, expect, it } from "vitest";
import flowerlar from "../../../icerik/yds/flowers.json";
import sorular from "../../../icerik/yds/soru-turu.json";
import { tamCumle } from "@/lib/icerik/yardimci";
import notlar from "../../../icerik/yds/notlar.json";
import {
  kalanGun,
  notParcalari,
  soruTurleri,
  turAdi,
  ydsDogrula,
  ydsNotlariDogrula,
  sinavIgnesi,
  ydsNotlariYukle,
  ydsSeviyesi,
  ydsYukle,
} from "./yds";

describe("YDS verisi", () => {
  it("90 Flower, 8'er yaprak, 270 soru; her soruda 5 şık ve geçerli doğru cevap", async () => {
    const v = await ydsYukle();
    expect(v.flowerlar).toHaveLength(90);
    expect(v.flowerlar.every((f) => f.yapraklar.length === 8)).toBe(true);
    expect(v.sorular).toHaveLength(270);
    for (const s of v.sorular) expect(Object.keys(s.siklar)).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("bozuk veri reddedilir", () => {
    expect(() => ydsDogrula(flowerlar.slice(1), sorular)).toThrow(/89 Flower/);
    expect(() => ydsDogrula(flowerlar, sorular.slice(3))).toThrow(/267 soru/);
    const bozuk = structuredClone(flowerlar);
    bozuk[0]!.yapraklar[0]!.tam = "yanlış";
    expect(() => ydsDogrula(bozuk, sorular)).toThrow(/tam cümle/);
    const dogruyaNeden = sorular.map((q, i) => (i ? q : { ...q, nedenler: { ...q.nedenler, [q.dogru]: "x" } }));
    expect(() => ydsDogrula(flowerlar, dogruyaNeden)).toThrow(/doğru şıkka/);
    const eksikNeden = sorular.map((q, i) => (i ? q : { ...q, nedenler: { A: "x" } }));
    expect(() => ydsDogrula(flowerlar, eksikNeden)).toThrow(/açıklaması eksik/);
  });

  it("ders bileşenine seviye olarak çevrilir: tam cümle ve Türkçe korunur", () => {
    const v = ydsDogrula(flowerlar, sorular);
    const s = ydsSeviyesi(v);
    expect(s.kaliplar).toHaveLength(90);
    v.flowerlar.forEach((f, i) =>
      f.yapraklar.forEach((y, j) => {
        const o = s.kaliplar[i]!.ogeler[j]!;
        expect(tamCumle(s.kaliplar[i]!, o)).toBe(y.tam);
        expect(o.ceviri).toBe(y.turkce);
        expect(o.alternatif).toBe(y.alternatif);
        expect(o.karsi).toBe(y.karsi_taraf);
      }),
    );
  });

  it("soru türleri ve sınava kalan gün", () => {
    const turler = soruTurleri(ydsDogrula(flowerlar, sorular).flowerlar);
    expect(turler[0]).toBe("Kelime (1-6)");
    expect(turAdi("Kelime (1-6)")).toBe("Kelime");
    expect(kalanGun(new Date("2027-03-27T12:00:00Z"), "2027-03-28")).toBe(1);
    expect(kalanGun(new Date("2027-03-27T22:30:00Z"), "2027-03-28")).toBe(0); // TR'de 28 Mart
    expect(kalanGun(new Date("2027-04-01T00:00:00Z"), "2027-03-28")).toBe(0);
  });
});

describe("YDS Kalıbın kuralı notları", () => {
  it("her Flower'ın (1–90) notu var", async () => {
    const m = await ydsNotlariYukle();
    expect([...m.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: 90 }, (_, i) => i + 1));
  });

  it("bozuk not reddedilir: tekrar, tek * ve boş alan", () => {
    expect(() => ydsNotlariDogrula([...notlar, notlar[0]])).toThrow(/iki kez/);
    const tek = structuredClone(notlar);
    tek[0]!.kural = "*due to edattır";
    expect(() => ydsNotlariDogrula(tek)).toThrow(/tek \*/);
    const bos = structuredClone(notlar);
    bos[0]!.dikkat = [];
    expect(() => ydsNotlariDogrula(bos)).toThrow();
  });

  it("not metni İngilizce / Türkçe parçalara ayrılır", () => {
    expect(notParcalari("*due to* edattır; *because* değil")).toEqual([
      { metin: "due to", en: true },
      { metin: " edattır; ", en: false },
      { metin: "because", en: true },
      { metin: " değil", en: false },
    ]);
  });
});

describe("Vızı'nın sınav iğnesi", () => {
  const nm = ydsNotlariDogrula(notlar);
  it("her Flower için ilk DİKKAT maddesi, çoğunlukla tek cümle; * işaretleri eşli", () => {
    expect(nm.size).toBe(90);
    let tekCumle = 0;
    for (const n of nm.values()) {
      const i = sinavIgnesi(n);
      expect(n.dikkat[0]!.startsWith(i)).toBe(true);
      expect((i.match(/\*/g)?.length ?? 0) % 2).toBe(0);
      expect(i.length).toBeLessThanOrEqual(150);
      if (!/[.!?]\s+\S/.test(i)) tekCumle++;
    }
    expect(tekCumle).toBeGreaterThanOrEqual(89);
  });

  it("iki cümlelik maddede ilk cümle alınır; kısa ilk cümle maddeyi bölmez", () => {
    expect(sinavIgnesi(nm.get(1)!)).toBe("*due to* edattır; ardından cümle gelmez.");
    expect(sinavIgnesi({ dikkat: ["Kısa cümle. *Bu* ikinci cümle."] })).toBe("Kısa cümle. *Bu* ikinci cümle.");
    expect(sinavIgnesi({ dikkat: ["Tek cümlelik bir uyarı burada duruyor."] })).toBe(
      "Tek cümlelik bir uyarı burada duruyor.",
    );
  });
});
