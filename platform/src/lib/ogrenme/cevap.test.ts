import { describe, expect, it } from "vitest";
import { cevapDogruMu, levenshtein, normalize } from "./cevap";

describe("normalize", () => {
  it("büyük harf, noktalama ve fazla boşluğu sadeleştirir", () => {
    expect(normalize("  I Know,  you!  ")).toBe("i know you");
  });
  it("İngilizce I'yı Türkçe kurala göre küçültmez", () => {
    expect(normalize("I")).toBe("i");
  });
  it("aksanları ve kıvrık kesme işaretini düzeltir", () => {
    expect(normalize("café don’t")).toBe("cafe don't");
  });
  it("Latin dışı harfleri silmez", () => {
    expect(normalize("Привет, мир")).toBe("привет мир");
  });
});

describe("levenshtein", () => {
  it.each([
    ["", "", 0],
    ["abc", "abc", 0],
    ["kitten", "sitting", 3],
    ["", "abc", 3],
  ])("%s → %s = %i", (a, b, d) => expect(levenshtein(a, b)).toBe(d));
});

describe("cevapDogruMu", () => {
  it("tam eşleşmeyi kabul eder", () => expect(cevapDogruMu("I know", "I know")).toBe(true));
  it("kesme işaretsiz yazımı kabul eder", () => expect(cevapDogruMu("I dont know", "I don't know")).toBe(true));
  it("küçük yazım hatasını kabul eder", () => expect(cevapDogruMu("I knw", "I know")).toBe(true));
  it("kısa cümlede 2 hatayı reddeder", () => expect(cevapDogruMu("I knwo", "I know")).toBe(false));
  it("uzun cümlede uzunluğa göre tolerans verir", () => {
    expect(cevapDogruMu("I usualy wake up erly", "I usually wake up early")).toBe(true);
  });
  it("farklı cümleyi reddeder", () => expect(cevapDogruMu("I want", "I know")).toBe(false));
  it("boş cevabı reddeder", () => expect(cevapDogruMu("   ", "I")).toBe(false));
  it("ek tolerans konuşma için payı artırır", () => {
    expect(cevapDogruMu("I wont water", "I want water")).toBe(true);
    expect(cevapDogruMu("a want wader", "I want water")).toBe(false);
    expect(cevapDogruMu("a want wader", "I want water", 1)).toBe(true);
  });
});
