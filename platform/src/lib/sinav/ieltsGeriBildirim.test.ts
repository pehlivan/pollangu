import { describe, expect, it } from "vitest";
import sahneler from "../../../icerik/ielts/sahneler.json";
import notlar from "../../../icerik/ielts/notlar.json";
import program from "../../../icerik/ielts/program.json";
import { ieltsDogrula } from "./ielts";
import {
  IeltsIstekSema,
  ieltsBildirBaglantisi,
  ieltsGorevMetni,
  ieltsKomut,
  ieltsSonucAyristir,
  olcutAdlari,
} from "./ieltsGeriBildirim";

const v = ieltsDogrula(sahneler, notlar, program);
const s1 = v.sahneler[0]!; // Task 1 (mektup)
const s2 = v.sahneler[1]!; // Task 2 (deneme)

const yazmaCevabi = {
  olcutler: [
    { ad: "Task achievement", band: 6, not: "Üç maddeye de değindin." },
    { ad: "Coherence and cohesion", band: "6,5", not: "Paragraflar düzenli." },
    { ad: "Lexical resource", band: 5.8, not: "Kelimeler uygun." },
    { ad: "Grammatical range and accuracy", band: 6, not: "Birkaç küçük hata var." },
  ],
  maddeler: [{ madde: "say which flat", karsilandi: "true" }],
  ton_uygun: true,
  kaliplar: [{ kalip: "I am writing to enquire about ...", kullanildi: true }],
  dil: [{ yanlis: "I am interesting", dogru: "I am interested" }],
  uzunluk: "155 kelime, sınırın üstünde.",
  band_alt: 6.5,
  band_ust: 6,
  sonraki_adim: "Kapanışı Yours faithfully ile yap.",
};

describe("IELTS geri bildirim isteği", () => {
  it("sinav alanı ve sınırlar", () => {
    expect(IeltsIstekSema.safeParse({ sinav: "ielts", sahne: 1, gorev: "yaz", metin: "Dear Sir" }).success).toBe(true);
    expect(IeltsIstekSema.safeParse({ sahne: 1, gorev: "yaz", metin: "x" }).success).toBe(false);
    expect(IeltsIstekSema.safeParse({ sinav: "ielts", sahne: 1, gorev: "konus", part: 4, metin: "x" }).success).toBe(
      false,
    );
  });
  it("görev metni veriden gelir", () => {
    expect(ieltsGorevMetni(s1, { gorev: "yaz" })).toContain("Task 1");
    expect(ieltsGorevMetni(s2, { gorev: "yaz" })).toContain("Task 2");
    expect(ieltsGorevMetni(s1, { gorev: "konus", part: 2 })).toContain(s1.gorev.konus.part2.konu);
    expect(ieltsGorevMetni(s1, { gorev: "konus", part: 3, soru: 1 })).toContain(s1.gorev.konus.part3[1]!);
  });
  it("ölçütler: Task 1/2 ve konuşmada telaffuz yok", () => {
    expect(olcutAdlari(s1, "yaz")[0]).toBe("Task achievement");
    expect(olcutAdlari(s2, "yaz")[0]).toBe("Task response");
    expect(olcutAdlari(s1, "konus")).toHaveLength(3);
    expect(olcutAdlari(s1, "konus").join(" ")).not.toMatch(/Pronunciation/);
  });
  it("komut kişisel bilgiyi maskeler, kalıpları ve tonu anar", () => {
    const k = ieltsKomut(s1, { sinav: "ielts", sahne: 1, gorev: "yaz", metin: "Mail me at a@b.com or 0555 123 4567" });
    expect(k.kullanici).toContain("[e-posta]");
    expect(k.kullanici).toContain("[telefon]");
    expect(k.sistem).toContain(s1.flowers[0]!.kalip);
    expect(k.sistem).toContain("ton_uygun");
    const kk = ieltsKomut(s1, {
      sinav: "ielts",
      sahne: 1,
      gorev: "konus",
      part: 1,
      soru: 0,
      metin: "I live in a flat",
    });
    expect(kk.sistem).toContain("Telaffuzu değerlendirme");
    expect(kk.kullanici).not.toContain("MODEL CEVAP");
  });
});

describe("IELTS geri bildirim cevabı", () => {
  it("küçük kusurlar onarılır", () => {
    const a = ieltsSonucAyristir("```json\n" + JSON.stringify(yazmaCevabi) + "\n```", false);
    expect(a.sonuc).not.toBeNull();
    const s = a.sonuc!;
    expect(s.olcutler[1]!.band).toBe(6.5);
    expect(s.olcutler[2]!.band).toBe(6);
    expect([s.band_alt, s.band_ust]).toEqual([6, 6.5]);
    expect(s.maddeler?.[0]?.karsilandi).toBe(true);
  });
  it("konuşmada uzunluk atılır, eksik sonraki adım reddedilir", () => {
    const k = ieltsSonucAyristir(JSON.stringify({ ...yazmaCevabi, olcutler: yazmaCevabi.olcutler.slice(1) }), true);
    expect(k.sonuc?.uzunluk).toBeUndefined();
    expect(ieltsSonucAyristir(JSON.stringify({ ...yazmaCevabi, sonraki_adim: "" }), false).sonuc).toBeNull();
    expect(ieltsSonucAyristir("bozuk", false).sonuc).toBeNull();
  });
  it("Bildir bağlantısı öğrenci metnini taşımaz", () => {
    const s = ieltsSonucAyristir(JSON.stringify(yazmaCevabi), false).sonuc!;
    const b = decodeURIComponent(ieltsBildirBaglantisi(s, "Sahne 1 · Yazma"));
    expect(b).toMatch(/^mailto:info@pollangu\.com/);
    expect(b).toContain("IELTS Bahçesi");
    expect(b.length).toBeLessThan(2200);
  });
});
