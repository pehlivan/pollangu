import { describe, expect, it } from "vitest";
import { cevapDogruMu, levenshtein, normalize, yaprakCevabiDogruMu } from "./cevap";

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

describe("yaprakCevabiDogruMu (yazma: kalıp hazır, yalnız yaprak)", () => {
  const d = (v: string, kalip = "I am", kelime = "hungry") => yaprakCevabiDogruMu(v, kalip, kelime);
  it("yalnız yaprağı kabul eder", () => expect(d("hungry")).toBe(true));
  it("yaprakta iki harf hatasını reddeder", () => expect(d("hungyr")).toBe(false));
  it("yaprakta tek harf hatasını kabul eder", () => expect(d("hungri")).toBe(true));
  it("tüm cümleyi de kabul eder", () => expect(d("I am hungry")).toBe(true));
  it("büyük/küçük harf ve noktalama önemsiz", () => expect(d("i am Hungry!")).toBe(true));
  it("kalıpta küçük hatalı tüm cümleyi kabul eder", () => expect(d("I m hungry")).toBe(true));
  it("yanlış yaprağı reddeder", () => expect(d("happy")).toBe(false));
  it("yalnız kalıbı reddeder", () => expect(d("I am")).toBe(false));
  it("boşu reddeder", () => expect(d("  ")).toBe(false));
  it("uzun kalıpta yanlış kelime 'küçük hata' sayılmaz", () => {
    expect(yaprakCevabiDogruMu("I would like to have a pen", "I would like to have a", "tea")).toBe(false);
    expect(yaprakCevabiDogruMu("tea", "I would like to have a", "tea")).toBe(true);
    expect(yaprakCevabiDogruMu("I would like to have a tea", "I would like to have a", "tea")).toBe(true);
  });
  it("çok kelimeli yaprak", () => {
    expect(yaprakCevabiDogruMu("a glass of water", "I want", "a glass of water")).toBe(true);
    expect(yaprakCevabiDogruMu("dont know", "I", "don't know")).toBe(true);
  });
});

describe("yaprakCevabiDogruMu (Almanca boşluklu kalıp)", () => {
  const d = (v: string) => yaprakCevabiDogruMu(v, "Ich … gern", "lese … Bücher", "Ich lese gern Bücher");
  it("yaprak parçalarını sırayla kabul eder", () => {
    expect(d("lese Bücher")).toBe(true);
    expect(d("lese … Bücher")).toBe(true);
  });
  it("tüm cümleyi kabul eder", () => expect(d("ich lese gern bucher")).toBe(true));
  it("yanlış fiili reddeder", () => expect(d("schreibe Bücher")).toBe(false));
  it("kelime sırası değişen cümle: yaprak ya da ayrıca yazılmış tam cümle", () => {
    const t = (v: string) => yaprakCevabiDogruMu(v, "Ich habe noch nie", "in Japan", "Ich war noch nie in Japan");
    expect(t("in Japan")).toBe(true);
    expect(t("Ich war noch nie in Japan")).toBe(true);
  });
  it("ß yerine ss yazılabilir", () => expect(normalize("Straße")).toBe(normalize("Strasse")));
});

describe("Rusça karşılaştırma", () => {
  it("vurgu işareti (´) ve ё/е farkı yok sayılır, й korunur", () => {
    expect(normalize("Я студе́нт")).toBe("я студент");
    expect(cevapDogruMu("я студент", "Я студе́нт")).toBe(true);
    expect(cevapDogruMu("он живет", "он живёт")).toBe(true);
    expect(normalize("Мой")).toBe("мой");
    expect(normalize("мой")).not.toBe(normalize("мои"));
  });
  it("virgülle başlayan yaprak: virgülsüz yazım da kabul", () => {
    const d = (v: string) => yaprakCevabiDogruMu(v, "Я не зна́ю", ", где он живёт", "Я не зна́ю, где он живёт");
    expect(d("где он живет")).toBe(true);
    expect(d("я не знаю где он живёт")).toBe(true);
  });
});

describe("Arapça karşılaştırma", () => {
  it("harekesiz yazım ve hemze/tâ merbûta farkı doğru sayılır", () => {
    expect(normalize("أَنَا طَالِبٌ")).toBe("انا طالب");
    expect(cevapDogruMu("انا طالب", "أَنَا طَالِبٌ")).toBe(true);
    expect(cevapDogruMu("مدرسه", "مَدْرَسَةٌ")).toBe(true);
    expect(cevapDogruMu("انا معلم", "أَنَا طَالِبٌ")).toBe(false);
  });
  it("bitişik yazımda yaprak ya da tam cümle kabul", () => {
    const d = (v: string) => yaprakCevabiDogruMu(v, "لَمْ أَعْرِفْ", "ـهَا", "لَمْ أَعْرِفْهَا");
    expect(d("ها")).toBe(true);
    expect(d("لم اعرفها")).toBe(true);
  });
});
