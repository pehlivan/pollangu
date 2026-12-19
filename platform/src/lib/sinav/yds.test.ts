import { describe, expect, it } from "vitest";
import flowerlar from "../../../icerik/yds/flowers.json";
import sorular from "../../../icerik/yds/soru-turu.json";
import { tamCumle } from "@/lib/icerik/yardimci";
import { kalanGun, soruTurleri, turAdi, ydsDogrula, ydsSeviyesi, ydsYukle } from "./yds";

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
