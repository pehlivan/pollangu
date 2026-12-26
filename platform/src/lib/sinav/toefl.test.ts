import { describe, expect, it } from "vitest";
import parcalar from "../../../icerik/toefl/parcalar.json";
import notlar from "../../../icerik/toefl/notlar.json";
import program from "../../../icerik/toefl/program.json";
import {
  bosluklar,
  cumleDogruMu,
  cumlelereBol,
  harfDogruMu,
  flowerParcasi,
  kalipVurgula,
  kelimeSayisi,
  konusmaSatirlari,
  TOEFL_SIKLAR,
  toeflDogrula,
  toeflFlowerlari,
  toeflSeviyesi,
} from "./toefl";
import { tamCumle } from "@/lib/icerik/yardimci";

const v = toeflDogrula(parcalar, notlar, program);

describe("TOEFL verisi", () => {
  it("10 Parça, 30 Flower, 240 farklı cümle, 30 not", () => {
    expect(v.parcalar).toHaveLength(10);
    expect(toeflFlowerlari(v)).toHaveLength(30);
    expect(new Set(toeflFlowerlari(v).flatMap((f) => f.yapraklar.map((y) => y.tam))).size).toBe(240);
    expect(v.notlar.size).toBe(30);
    expect(v.program.filter((p) => p.ilk_surumde)).toHaveLength(10);
  });

  it("dört şıklı sorular (Oku, Dinle, Cevabı Seç) dengeli: A 28, B 27, C 28, D 28", () => {
    const say: Record<string, number> = {};
    for (const p of v.parcalar)
      for (const q of [...p.oku.sorular, ...p.dinle.sorular, ...p.soru_turu.map((t) => t.cevabi_sec)]) {
        expect(TOEFL_SIKLAR).toContain(q.dogru);
        say[q.dogru] = (say[q.dogru] ?? 0) + 1;
      }
    expect(say).toEqual({ A: 28, B: 27, C: 28, D: 28 });
  });

  it("Flower'ın kalıbı cümlelerde geçer; tam cümle doğrudan kullanılır", () => {
    const s = toeflSeviyesi(v);
    expect(s.kaliplar).toHaveLength(30);
    expect(s.kaliplar[0]!.grup).toBe("Parça 1");
    expect(s.kaliplar[0]!.not).toContain("*be known as*");
    for (const k of s.kaliplar)
      for (const o of k.ogeler) {
        expect(tamCumle(k, o)).toBe(o.tam);
        expect(o.tam!.toLowerCase()).toContain(k.kalip.replace(/[,.]$/, "").toLowerCase());
      }
  });

  it("Harf Tamamla ve Parça Turu cevapları boşluklara uyar", () => {
    for (const p of v.parcalar) {
      const kutu = bosluklar(p.parca_turu.metin);
      p.parca_turu.cevaplar.forEach((c, i) => {
        expect(c.toLowerCase().startsWith(kutu[i]!.on.toLowerCase()), `${p.no}: ${c}`).toBe(true);
        expect(c.length - kutu[i]!.on.length, `${p.no}: ${c}`).toBe(kutu[i]!.bos);
      });
      for (const t of p.soru_turu) {
        const b = bosluklar(t.harf_tamamla.metin);
        t.harf_tamamla.cevaplar.forEach((c, i) => {
          expect(c.toLowerCase().startsWith(b[i]!.on.toLowerCase()), `${p.no}: ${c}`).toBe(true);
          expect(c.length - b[i]!.on.length, `${p.no}: ${c}`).toBe(b[i]!.bos);
        });
      }
    }
  });

  it("bozuk veri reddedilir", () => {
    const bozuk = structuredClone(parcalar) as typeof parcalar;
    bozuk.parcalar[0]!.oku.sorular.pop();
    expect(() => toeflDogrula(bozuk, notlar, program)).toThrow(/Oku soru sayısı/);
    const tekrar = structuredClone(parcalar) as typeof parcalar;
    tekrar.parcalar[0]!.flowers[0]!.yapraklar[1]!.tam = tekrar.parcalar[0]!.flowers[0]!.yapraklar[0]!.tam;
    expect(() => toeflDogrula(tekrar, notlar, program)).toThrow(/iki kez/);
  });
});

describe("yardımcılar", () => {
  it("bosluklar, konuşma satırları, vurgulama, kelime sayısı", () => {
    expect(bosluklar("This pro____ is kn___ as")).toEqual([
      { bas: 5, son: 12, on: "pro", bos: 4 },
      { bas: 16, son: 21, on: "kn", bos: 3 },
    ]);
    expect(konusmaSatirlari(["Student: Hi there.", "Plain line."])).toEqual([
      { kim: "Student", metin: "Hi there." },
      { kim: "", metin: "Plain line." },
    ]);
    expect(kalipVurgula("So this process is known as swarming.", ["This process is known as"])).toEqual([
      { metin: "So ", kalip: false },
      { metin: "this process is known as", kalip: true },
      { metin: " swarming.", kalip: false },
    ]);
    expect(kelimeSayisi("  I partly agree,  with Maya. ")).toBe(5);
    expect(flowerParcasi(1)).toBe(1);
    expect(flowerParcasi(4)).toBe(2);
    expect(flowerParcasi(30)).toBe(10);
  });

  it("Harf Tamamla, Cümle Kur ve cümle bölme", () => {
    expect(harfDogruMu("pro", "CESS", "process")).toBe(true);
    expect(harfDogruMu("pro", "ces", "process")).toBe(false);
    expect(cumleDogruMu(["the colony", "This process", "is known as"], "This process is known as the colony")).toBe(
      false,
    );
    expect(cumleDogruMu(["this process", "is known as", "swarming"], "This process is known as swarming.")).toBe(true);
    expect(cumlelereBol("Hi, Dr. Rivera. I was wondering. OK? Yes!")).toEqual([
      "Hi, Dr. Rivera.",
      "I was wondering.",
      "OK?",
      "Yes!",
    ]);
  });
});
