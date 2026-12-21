import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AV_SORU_SAYISI, avSorulari, celdiriciAciklama, celdiriciKapsami, nottakiCumle } from "./celdirici";
import { ydsDogrula, ydsNotlariDogrula, type YdsSoru } from "./yds";

const oku = (ad: string) => JSON.parse(readFileSync(new URL(`../../../icerik/yds/${ad}`, import.meta.url), "utf8"));
const v = ydsDogrula(oku("flowers.json"), oku("soru-turu.json"));
const notlar = ydsNotlariDogrula(oku("notlar.json"));

describe("çeldirici açıklaması", () => {
  it("şık notta italik geçiyorsa o cümle gösterilir", () => {
    const not = {
      sinavda: "Şıklarda *because, despite, in spite of, thanks to* birlikte çıkar. Anlam tersse *despite*.",
      dikkat: ["*due to* edattır; ardından cümle gelmez."],
    };
    expect(nottakiCumle("in spite of", not)).toBe(
      "Şıklarda *because, despite, in spite of, thanks to* birlikte çıkar.",
    );
    expect(nottakiCumle("because", not)).toBe("Şıklarda *because, despite, in spite of, thanks to* birlikte çıkar.");
    expect(nottakiCumle("instead of", not)).toBe(null);
    // Türkçe sözcük italik değilse eşleşmez ("ton" gibi).
    expect(nottakiCumle("ton", { sinavda: "Ton sıfatları sorulur.", dikkat: ["x"] })).toBe(null);
  });

  it("doğru şıkta açıklama yok; bulunamayan çeldiricide genel cümle, boş kalmaz", () => {
    const q = v.sorular.find((s) => s.tip === "Boşluk doldurma")!;
    expect(celdiriciAciklama(q, q.dogru, notlar.get(q.flower))).toBe(null);
    for (const s of v.sorular)
      for (const h of ["A", "B", "C", "D", "E"] as const) {
        const a = celdiriciAciklama(s, h, notlar.get(s.flower));
        if (h === s.dogru) continue;
        expect(a?.metin.trim().length).toBeGreaterThan(10);
      }
  });

  it("her çeldiricinin içerikte kendi açıklaması var; doğru şıkta yok", () => {
    const k = celdiriciKapsami(v, notlar);
    expect(k).toEqual({ toplam: v.sorular.length * 4, soru: v.sorular.length * 4, not: 0, genel: 0 });
    for (const q of v.sorular) expect(q.nedenler?.[q.dogru]).toBeUndefined();
  });

  it("içerikteki açıklama nottan ve genel cümleden önce gelir", () => {
    const q = v.sorular.find((s) => s.id === 1)!;
    expect(celdiriciAciklama(q, "A", notlar.get(1))).toEqual({ metin: q.nedenler!.A, kaynak: "soru" });
    const nedensiz = { ...q, nedenler: undefined };
    expect(celdiriciAciklama(nedensiz, "A", notlar.get(1))?.kaynak).toBe("not");
    expect(celdiriciAciklama(nedensiz, "D", notlar.get(1))?.kaynak).toBe("genel");
  });

  it("düzeltilen şıklar (154E, 225E, 234C)", () => {
    const sik = (id: number, h: "C" | "E") => v.sorular.find((s) => s.id === id)!.siklar[h];
    expect(sik(154, "E")).toBe("In case");
    expect(sik(225, "E")).toBe("I'm not so sure, because the museum closes early");
    expect(sik(234, "C")).toBe("I wish I had parked closer");
  });
});

describe("av soruları", () => {
  const sabit = () => 0.42;
  it("hiç çalışmamışa baştaki Flower'lardan 5 soru", () => {
    const q = avSorulari(v, {}, sabit);
    expect(q).toHaveLength(AV_SORU_SAYISI);
    expect(Math.max(...q.map((x) => x.flower))).toBeLessThanOrEqual(2);
  });

  it("önce Soru Turu'nda yanlış yapılanlar, sonra çalışılan Flower'lar; tekrar yok", () => {
    const yanlis = v.sorular.filter((q) => q.flower === 40).slice(0, 2);
    const s = {
      b: { "30": 1 },
      c: Object.fromEntries(yanlis.map((q): [string, string] => [String(q.id), "A0"])),
    };
    const q = avSorulari(v, s, sabit);
    expect(
      q
        .slice(0, 2)
        .map((x) => x.id)
        .sort(),
    ).toEqual(yanlis.map((x) => x.id).sort());
    expect(q.slice(2).every((x: YdsSoru) => x.flower === 30 || x.flower === 40)).toBe(true);
    expect(new Set(q.map((x) => x.id)).size).toBe(q.length);
  });
});
