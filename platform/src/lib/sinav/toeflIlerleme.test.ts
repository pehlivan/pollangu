import { describe, expect, it } from "vitest";
import parcalar from "../../../icerik/toefl/parcalar.json";
import notlar from "../../../icerik/toefl/notlar.json";
import program from "../../../icerik/toefl/program.json";
import { toeflDogrula } from "./toefl";
import {
  adimAcikMi,
  bantCefr,
  cevapDizisiYaz,
  cevaplanan,
  dogruSayisi,
  esikAsildiMi,
  siraliIlkBeceri,
  siraliKilitliBeceriler,
  oranBandi,
  parcaAdimlari,
  parcaGuncelle,
  siradakiAdim,
  siradakiParca,
  toeflBirlestir,
  toeflCoz,
  toeflFlowerBittiMi,
  toeflTahmini,
  turlarBittiMi,
  type ToeflIlerlemesi,
} from "./toeflIlerleme";

const v = toeflDogrula(parcalar, notlar, program);
const p1 = v.parcalar[0]!;

describe("TOEFL ilerlemesi", () => {
  it("bozuk alanları süzer, bilinmeyenleri atar", () => {
    expect(toeflCoz(null)).toEqual({});
    expect(
      toeflCoz({
        xp: 5,
        t: "2026-12-22",
        b: { "1": 20444, "2": "x" },
        g: { "1": { o: "AB-C", l: "ZZ", k: 20444, w: [3, 4], v: [5, 2] }, abc: { t: 1 }, "2": { q: 1 } },
      }),
    ).toEqual({ t: "2026-12-22", b: { "1": 20444 }, g: { "1": { o: "AB-C", k: 20444, w: [3, 4] } } });
  });

  it("cevap dizisi yazılır ve sayılır", () => {
    const d = cevapDizisiYaz(undefined, 5, 2, "C");
    expect(d).toBe("--C--");
    expect(cevaplanan(d)).toBe(1);
    expect(dogruSayisi("ABCD", [{ dogru: "A" }, { dogru: "C" }, { dogru: "C" }, { dogru: "A" }])).toBe(2);
  });

  it("adımlar sırayla açılır; sıradaki adım ve Parça", () => {
    let s: ToeflIlerlemesi = {};
    let d = parcaAdimlari(s, p1);
    expect(siradakiAdim(d)).toBe("oku");
    expect(adimAcikMi(d, "oku")).toBe(true);
    expect(adimAcikMi(d, "flower")).toBe(false);
    s = parcaGuncelle(s, 1, (g) => ({ ...g, o: "ABCDA" }));
    d = parcaAdimlari(s, p1);
    expect(adimAcikMi(d, "flower")).toBe(true);
    expect(adimAcikMi(d, "dinle")).toBe(false);
    s = { ...s, b: { "1": 1, "2": 1, "3": 1 } };
    expect(siradakiAdim(parcaAdimlari(s, p1))).toBe("dinle");
    s = parcaGuncelle(s, 1, (g) => ({ ...g, l: "ABCD", k: 1, y: 1 }));
    expect(siradakiAdim(parcaAdimlari(s, p1))).toBe("tur");
    expect(turlarBittiMi({ s: "111111111", r: "1111111111" })).toBe(true);
    expect(turlarBittiMi({ s: "11111111-", r: "1111111111" })).toBe(false);
    expect(siradakiParca(s, v)?.no).toBe(1);
    s = parcaGuncelle(s, 1, (g) => ({ ...g, t: 2 }));
    expect(siradakiAdim(parcaAdimlari(s, p1))).toBeNull();
    expect(siradakiParca(s, v)?.no).toBe(2);
  });

  it("birleştirme: cevaplar soru soru, ilk bitiş günü, iki taraf kaybolmaz", () => {
    const a: ToeflIlerlemesi = { g: { "1": { o: "AB---", t: 9 } }, b: { "1": 5 } };
    const b: ToeflIlerlemesi = { g: { "1": { o: "--CDA", t: 7 }, "2": { l: "AAA" } }, b: { "2": 6 }, t: "2026-12-20" };
    expect(toeflBirlestir(a, b)).toEqual({
      b: { "1": 5, "2": 6 },
      t: "2026-12-20",
      g: { "1": { o: "ABCDA", t: 7 }, "2": { l: "AAA" } },
    });
    expect(toeflBirlestir(a, null)).toBe(a);
  });
});

describe("tahmini seviye", () => {
  it("bant eşlemesi ve CEFR", () => {
    expect([0.3, 0.45, 0.6, 0.75, 0.9].map(oranBandi)).toEqual([2, 3, 3.5, 4.5, 5]);
    expect([2, 3, 3.5, 4.5, 5, 6].map(bantCefr)).toEqual(["A2", "B1", "B1", "B2", "C1", "C2"]);
  });

  it("yeterli veri yoksa null; varsa beceri başına bant", () => {
    expect(toeflTahmini({}, v)).toEqual({ okuma: null, dinleme: null, yazma: null, konusma: null });
    const g: ToeflIlerlemesi["g"] = {};
    for (const p of v.parcalar.slice(0, 6))
      g[p.no] = {
        o: p.oku.sorular.map((q) => q.dogru).join(""),
        l: p.dinle.sorular.map(() => "A").join(""),
        w: [3.5, 4],
        ...(p.no <= 2 ? { v: [4, 5] as [number, number] } : {}),
      };
    const t = toeflTahmini({ g }, v);
    expect(t.okuma).toMatchObject({ bant: 5, cefr: "C1" });
    expect(t.dinleme?.veri).toBe(22);
    expect(t.yazma).toMatchObject({ bant: 4, veri: 6 });
    expect(t.konusma).toMatchObject({ bant: 4.5, cefr: "B2" });
  });
});

describe("TOEFL Flower bitişi", () => {
  // Kayıt: "dinleme.okuma.yazma.konuşma", 8'er yaprak.
  const p = (s: string) => ({ a: s });
  it("Dinleme aranmaz; Okuma, Yazma, Konuşma'nın her birinde 4 doğru yaprak yeter", () => {
    expect(toeflFlowerBittiMi(p("00000000.22220000.11110000.00002222"), "a", 8)).toBe(true);
    expect(toeflFlowerBittiMi(p("22222222.22222222.22222222.22200000"), "a", 8)).toBe(false);
  });
  it("konuşma tanıma yoksa Konuşma da aranmaz", () => {
    expect(toeflFlowerBittiMi(p("00000000.22220000.22220000.00000000"), "a", 8, true)).toBe(true);
    expect(toeflFlowerBittiMi(p("00000000.22220000.22200000.00000000"), "a", 8, true)).toBe(false);
  });
  it("ara ekran: becerinin 4. dolu yaprağı ilk kez gelince", () => {
    const k = p("00000000.22200000.00000000.00000000");
    expect(esikAsildiMi(k, "a", 8, "reading", 5)).toBe(true);
    // Zaten dolu yaprağı yeniden doğru cevaplamak sayıyı artırmaz.
    expect(esikAsildiMi(k, "a", 8, "reading", 1)).toBe(false);
    // Eşik zaten aşılmışsa yeniden çıkmaz.
    expect(esikAsildiMi(p("00000000.22220000.00000000.00000000"), "a", 8, "reading", 6)).toBe(false);
    expect(esikAsildiMi(k, "a", 8, "writing", 0)).toBe(false);
  });
  it("sıralı kilit (IELTS Academic): Okuma → Yazma → Konuşma, 4 doğru sıradakini açar", () => {
    const kil = (x: string) => [...siraliKilitliBeceriler(p(x), "a", 8)];
    expect(kil("00000000.00000000.00000000.00000000")).toEqual(["writing", "speaking"]);
    expect(kil("00000000.22200000.00000000.00000000")).toEqual(["writing", "speaking"]);
    expect(kil("00000000.22220000.00000000.00000000")).toEqual(["speaking"]);
    // İkinci denemedeki doğru (1) da sayılır.
    expect(kil("00000000.22220000.11110000.00000000")).toEqual([]);
    expect(siraliIlkBeceri(p("00000000.22220000.11100000.00000000"), "a", 8)).toBe("writing");
    expect(siraliIlkBeceri(p("00000000.22220000.22220000.22220000"), "a", 8)).toBe("reading");
  });
});
