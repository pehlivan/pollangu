import { describe, expect, it } from "vitest";
import sahneler from "../../../icerik/ielts/sahneler.json";
import notlar from "../../../icerik/ielts/notlar.json";
import program from "../../../icerik/ielts/program.json";
import { ieltsDogrula } from "./ielts";
import {
  adimAcikMi,
  dosyaAdimlari,
  ieltsBirlestir,
  ieltsCoz,
  ieltsFlowerBittiMi,
  ieltsTahmini,
  ieltsTurlarBittiMi,
  kalanGun,
  sahneAdimlari,
  sahneGuncelle,
  siradakiAdim,
  siradakiSahne,
} from "./ieltsIlerleme";

const v = ieltsDogrula(sahneler, notlar, program);
const s1 = v.sahneler[0]!;

describe("IELTS ilerlemesi", () => {
  it("bozuk alanları atar, geçerlileri tutar", () => {
    expect(
      ieltsCoz({
        h: 6.5,
        e: "2027-05-01",
        i: 1,
        g: { "1": { o: "1101--", w: [5, 6], v: [10, 12], k: 3 }, x: { o: "1" } },
        bilinmeyen: 1,
      }),
    ).toEqual({ h: 6.5, e: "2027-05-01", i: 1, g: { "1": { o: "1101--", w: [5, 6], k: 3 } } });
    expect(ieltsCoz({ h: 8 })).toEqual({});
    expect(ieltsCoz(null)).toEqual({});
  });

  it("adımlar sırayla açılır, Sahne sırası", () => {
    let s = sahneGuncelle({}, 1, (p) => ({ ...p, o: "110101" }));
    const d = sahneAdimlari(s, s1);
    expect(d.oku).toBe(true);
    expect(adimAcikMi(d, "flower")).toBe(true);
    expect(adimAcikMi(d, "dinle")).toBe(false);
    expect(siradakiAdim(d)).toBe("flower");
    expect(siradakiSahne(s, v)?.no).toBe(1);
    s = sahneGuncelle(s, 1, (p) => ({ ...p, t: 5 }));
    expect(siradakiSahne(s, v)?.no).toBe(2);
    expect(ieltsTurlarBittiMi({ s: "111000111", r: "11011" })).toBe(true);
    expect(ieltsTurlarBittiMi({ s: "111000-11", r: "11011" })).toBe(false);
  });

  it("birleştirme: cevaplar soru soru, hedef bu cihazınki", () => {
    const b = ieltsBirlestir(
      { h: 6, g: { "1": { o: "1-----" } } },
      { h: 7, e: "2027-06-01", i: 1, g: { "1": { o: "-0----", k: 9 } } },
    );
    expect(b).toEqual({ h: 6, e: "2027-06-01", i: 1, g: { "1": { o: "10----", k: 9 } } });
  });

  it("tahmin: 20 cevap ve 2 geri bildirim gerekir", () => {
    const g: Record<string, { o: string; l: string; w?: [number, number] }> = {};
    for (let i = 1; i <= 3; i++)
      g[i] = { o: "111111", l: "111100", ...(i < 3 ? { w: [5, 6] as [number, number] } : {}) };
    expect(ieltsTahmini({ g: { "1": g["1"]! } }).okuma).toBeNull();
    const t = ieltsTahmini({ g: { ...g, "4": { o: "111111", l: "000000" } } });
    expect(t.okuma).toEqual({ band: 7, veri: 24 });
    expect(t.dinleme?.band).toBe(5);
    expect(t.yazma).toEqual({ band: 5.5, veri: 2 });
    expect(t.konusma).toBeNull();
  });

  it("kalan gün", () => {
    expect(kalanGun("2027-01-11", "2027-01-01")).toBe(10);
    expect(kalanGun("2026-12-01", "2027-01-01")).toBeNull();
    expect(kalanGun(undefined, "2027-01-01")).toBeNull();
  });
});

describe("ieltsFlowerBittiMi", () => {
  it("TOEFL kuralı: Dinleme aranmaz, Okuma/Yazma/Konuşma'da 4 doğru yeter; konuşma yoksa aranmaz", () => {
    const dort = "22220000";
    const uc = "22200000";
    const bos = "00000000";
    expect(ieltsFlowerBittiMi({ a: `${bos}.${dort}.${dort}.${dort}` }, "a", 8)).toBe(true);
    expect(ieltsFlowerBittiMi({ a: `${bos}.${dort}.${dort}.${uc}` }, "a", 8)).toBe(false);
    expect(ieltsFlowerBittiMi({ a: `${bos}.${dort}.${dort}.${bos}` }, "a", 8, true)).toBe(true);
    expect(ieltsFlowerBittiMi({ a: `${bos}.${dort}.${uc}.${dort}` }, "a", 8)).toBe(false);
  });
});

describe("IELTS Academic ilerlemesi", () => {
  it("academic ve tur süzülür; bozuk tur atılır", () => {
    expect(ieltsCoz({ academic: { b: { "1": 3 }, g: { "1": { o: "1101101" } }, x: 1 }, tur: "academic" })).toEqual({
      academic: { b: { "1": 3 }, g: { "1": { o: "1101101" } } },
      tur: "academic",
    });
    expect(ieltsCoz({ academic: [], tur: "toefl" })).toEqual({});
  });

  it("birleştirme: academic ayrı birleşir, tur bu cihazınki", () => {
    const b = ieltsBirlestir(
      { tur: "academic", academic: { g: { "1": { o: "1-" } } } },
      { tur: "gt", academic: { g: { "1": { o: "-0" } }, b: { "2": 5 } }, g: { "3": { t: 4 } } },
    );
    expect(b.tur).toBe("academic");
    expect(b.academic).toEqual({ g: { "1": { o: "10" } }, b: { "2": 5 } });
    expect(b.g).toEqual({ "3": { t: 4 } });
  });

  it("Dosya adımları", () => {
    const dosya = { no: 1, flowers: [{ no: 1 }, { no: 2 }, { no: 3 }] };
    const n = { oku: 7, dinle: 6 };
    expect(dosyaAdimlari(undefined, dosya, n)).toEqual({
      oku: false,
      flower: false,
      dinle: false,
      gorev: false,
      tur: false,
    });
    const d = dosyaAdimlari({ g: { "1": { o: "1111100", k: 1, y: 1 } }, b: { "1": 1, "2": 1, "3": 1 } }, dosya, n);
    expect(d).toEqual({ oku: true, flower: true, dinle: false, gorev: true, tur: false });
  });

  it("tahmin: Okuma/Yazma türe göre ayrı, Dinleme/Konuşma ortak", () => {
    const on = (d: string) => ({ o: d, l: d });
    const gt = Object.fromEntries(
      [1, 2, 3, 4].map((i) => [String(i), { ...on("111111"), w: [6, 7] as [number, number] }]),
    );
    const ac = Object.fromEntries([1, 2, 3].map((i) => [String(i), { ...on("0000000") }]));
    const s = { g: gt, academic: { g: ac } };
    const tg = ieltsTahmini(s, "gt");
    const ta = ieltsTahmini(s, "academic");
    expect(tg.okuma?.veri).toBe(24);
    expect(ta.okuma?.veri).toBe(21);
    expect(ta.okuma!.band).toBeLessThan(tg.okuma!.band);
    expect(tg.dinleme).toEqual(ta.dinleme);
    expect(tg.dinleme?.veri).toBe(45);
    expect(tg.yazma?.veri).toBe(4);
    expect(ta.yazma).toBeNull();
  });
});
