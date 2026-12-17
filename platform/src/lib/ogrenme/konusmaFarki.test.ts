import { describe, expect, it } from "vitest";
import { kelimeFarki, tutmayanSayisi } from "./konusmaFarki";

const tutmayan = (b: string, d: string) =>
  kelimeFarki(b, d)
    .filter((f) => !f.tuttu)
    .map((f) => f.kelime);

describe("kelimeFarki", () => {
  it("tam eşleşmede hepsi tutar", () => {
    expect(tutmayanSayisi(kelimeFarki("I am hungry.", "i am hungry"))).toBe(0);
  });

  it("yanlış duyulan kelimeyi işaretler, ekrandaki biçimi korur", () => {
    expect(tutmayan("I am hungry.", "I am angry")).toEqual(["hungry."]);
  });

  it("eksik kelimeleri işaretler, fazla kelime tutanları bozmaz", () => {
    expect(tutmayan("I would like a cup of tea", "I like a cup of coffee please")).toEqual(["would", "tea"]);
  });

  it("küçük tanıma farklarını tutmuş sayar", () => {
    expect(tutmayan("My favourite colour is blue", "my favorite color is blue")).toEqual([]);
    expect(tutmayan("It's raining", "its raining")).toEqual([]);
  });

  it("hiç duyulmadıysa hepsi tutmaz", () => {
    expect(tutmayan("Ich lese gern Bücher", "")).toEqual(["Ich", "lese", "gern", "Bücher"]);
  });

  it("Rusça vurgu ve Arapça hareke karşılaştırmada yok sayılır", () => {
    expect(tutmayan("Я рабо́таю до́ма", "я работаю дома")).toEqual([]);
    expect(tutmayan("أَنَا طَالِبٌ", "انا طالب")).toEqual([]);
  });

  it("yalnız noktalamadan oluşan parça tutmuş sayılır", () => {
    expect(tutmayan("Yes — I can", "yes I can")).toEqual([]);
  });

  it("tireli kelime bütün parçaları duyulunca tutar", () => {
    expect(tutmayan("C'est-à-dire non", "c'est a dire non")).toEqual([]);
    expect(tutmayan("C'est-à-dire non", "c'est dire non")).toEqual(["C'est-à-dire"]);
  });

  it("kelime sırası değişince sıra dışı kalan işaretlenir", () => {
    expect(tutmayanSayisi(kelimeFarki("I can swim well", "well I can swim"))).toBe(1);
  });
});
