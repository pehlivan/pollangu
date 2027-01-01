import { describe, expect, it } from "vitest";
import sahneler from "../../../icerik/ielts/sahneler.json";
import notlar from "../../../icerik/ielts/notlar.json";
import program from "../../../icerik/ielts/program.json";
import {
  eslestirmeHarfleri,
  flowerSahnesi,
  ieltsDogrula,
  ieltsKelimeSayisi,
  ieltsNorm,
  ieltsOranBandi,
  ieltsSeviyesi,
  sahneTuruDenetle,
  soruSecenekleri,
  soylenecekParcalar,
  tamamlamaDenetle,
} from "./ielts";
import { tamCumle } from "@/lib/icerik/yardimci";

const v = ieltsDogrula(sahneler, notlar, program);

describe("IELTS verisi", () => {
  it("10 Sahne, 30 Flower, 240 farklı cümle, 30 not, 120 Oku/Dinle sorusu", () => {
    expect(v.sahneler).toHaveLength(10);
    const fl = v.sahneler.flatMap((s) => s.flowers);
    expect(fl).toHaveLength(30);
    expect(new Set(fl.flatMap((f) => f.yapraklar.map((y) => y.tam))).size).toBe(240);
    expect(v.notlar.size).toBe(30);
    expect(v.sahneler.flatMap((s) => [...s.oku.sorular, ...s.dinle.sorular])).toHaveLength(120);
    expect(v.program.filter((p) => p.ilk_surum)).toHaveLength(10);
  });

  it("seviye: tam cümle hazır, grup Sahne N, not kuralı", () => {
    const sv = ieltsSeviyesi(v);
    expect(sv.kaliplar).toHaveLength(30);
    expect(sv.kaliplar[0]!.grup).toBe("Sahne 1");
    expect(tamCumle(sv.kaliplar[0]!, sv.kaliplar[0]!.ogeler[0]!)).toBe(v.sahneler[0]!.flowers[0]!.yapraklar[0]!.tam);
    expect(sv.kaliplar[0]!.not).toBe(v.notlar.get(1)!.kural);
    expect(flowerSahnesi(1)).toBe(1);
    expect(flowerSahnesi(30)).toBe(10);
  });

  it("bozuk veri reddedilir", () => {
    const bozuk = structuredClone(sahneler) as { sahneler: { oku: { sorular: unknown[] } }[] };
    bozuk.sahneler[0]!.oku.sorular.pop();
    expect(() => ieltsDogrula(bozuk, notlar, program)).toThrow();
  });

  it("seçenekler: eşleştirme harfleri, çoktan seçmeli, başlık", () => {
    expect(eslestirmeHarfleri("A (Mark), B (Lina) or C (Josh)").map((x) => x.etiket)).toEqual([
      "A · Mark",
      "B · Lina",
      "C · Josh",
    ]);
    expect(eslestirmeHarfleri("A, B ya da C").map((x) => x.deger)).toEqual(["A", "B", "C"]);
    expect(eslestirmeHarfleri("A Library, B Leisure Centre, C Recycling Centre, D Town Hall").at(-1)).toEqual({
      deger: "D",
      etiket: "D · Town Hall",
    });
    const b = v.sahneler[3]!.oku.sorular[0]!;
    expect(soruSecenekleri(b).map((x) => x.deger)).toContain("iii");
  });
});

describe("ieltsNorm", () => {
  it.each([
    ["£25", "25"],
    ["25 pounds", "25"],
    ["6am", "6:00am"],
    ["6 a.m.", "6:00am"],
    ["6.00 am", "6:00am"],
    ["7.30 pm", "7:30pm"],
    ["7:30 PM", "7:30pm"],
    ["February 22", "22 february"],
    ["22nd February", "22 february"],
    ["the 22nd of February", "22 february"],
    ["  Weekday   Evenings. ", "weekday evenings"],
    ["six", "6"],
    ["three years", "3 years"],
  ])("%s → %s", (a, b) => expect(ieltsNorm(a)).toBe(b));

  it("kelime sayısı: sayı serbest", () => {
    expect(ieltsKelimeSayisi("22 february", true)).toBe(1);
    expect(ieltsKelimeSayisi("22 february", false)).toBe(2);
  });
});

describe("tamamlama denetimi", () => {
  const q = (dogru: string, kelime = 2, sayi = true, soru = "x ______", kabul = [dogru]) => ({
    soru,
    dogru,
    kabul,
    kelime_siniri: { kelime, sayi },
  });
  it("kelime sınırını aşan cevap yanlış", () => {
    expect(tamamlamaDenetle(q("weekday evenings", 2, false), "on weekday evenings only")).toEqual({
      durum: "sinir",
      sinir: 2,
    });
  });
  it("neredeyse doğru (1 harf)", () => {
    expect(tamamlamaDenetle(q("Kaya"), "Kaia")).toEqual({ durum: "neredeyse", dogrusu: "Kaya" });
    expect(tamamlamaDenetle(q("ill", 1, false), "il").durum).toBe("yanlis");
  });
  it("biçim farkları doğru", () => {
    expect(tamamlamaDenetle(q("£25", 2, true, "x", ["£25", "25 pounds"]), "25").durum).toBe("dogru");
    expect(tamamlamaDenetle(q("22 February"), "February 22").durum).toBe("dogru");
    expect(tamamlamaDenetle(q("6", 1, true, "open from ______ am"), "6am").durum).toBe("dogru");
    expect(tamamlamaDenetle(q("6", 1, true, "open from ______ am"), "6").durum).toBe("dogru");
    expect(tamamlamaDenetle(q("8.45 am"), "8:45am").durum).toBe("dogru");
  });
  it("Sahne Turu", () => {
    expect(sahneTuruDenetle("£5 a month", "5 pounds a month").durum).toBe("dogru");
    expect(soylenecekParcalar('"H-A-R-R-I-N-G-T-O-N"')).toHaveLength(10);
    expect(soylenecekParcalar('"about twenty minutes"')).toEqual(["about twenty minutes"]);
    expect(soylenecekParcalar('"from nine to eight" (am / pm)')).toEqual(["from nine to eight"]);
    expect(sahneTuruDenetle("Tuesday, 10 am", "tuesday 10am").durum).toBe("dogru");
  });
  it("veri: her tamamlama sorusunun doğrusu kendi denetiminden geçer", () => {
    for (const s of v.sahneler)
      for (const x of [...s.oku.sorular, ...s.dinle.sorular])
        if (x.tip === "tamamlama") for (const k of x.kabul) expect(tamamlamaDenetle(x, k).durum, k).toBe("dogru");
    for (const s of v.sahneler)
      for (const m of s.sahne_turu.maddeler) expect(sahneTuruDenetle(m.cevap, m.cevap).durum).toBe("dogru");
  });
  it("band eşlemesi", () => {
    expect(ieltsOranBandi(0.3)).toBe(4);
    expect(ieltsOranBandi(0.9)).toBe(7);
  });
});

describe("ieltsNorm rakam grupları", () => {
  it("telefon numarasındaki boşluklar önemsiz", () => {
    expect(sahneTuruDenetle("07700 900 418", "07700900418").durum).toBe("dogru");
    expect(sahneTuruDenetle("14 Bridge Street", "14 bridge street").durum).toBe("dogru");
  });
});
