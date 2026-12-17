import { describe, expect, it } from "vitest";
import { okumaSuresiMs, seseUygun, yavasParcalar } from "./okuma";

describe("okuma süresi", () => {
  it("boş metin için sıfır", () => {
    expect(okumaSuresiMs("   ")).toBe(0);
  });

  it("uzun metin ve yavaş hız daha uzun sürer, üst sınır 8 sn", () => {
    const kisa = okumaSuresiMs("I know");
    const uzun = okumaSuresiMs("I would like to drink a glass of water");
    expect(uzun).toBeGreaterThan(kisa);
    expect(okumaSuresiMs("I know", 0.5)).toBeGreaterThan(kisa);
    expect(okumaSuresiMs("a".repeat(1000))).toBe(8000);
    expect(okumaSuresiMs("I know", 0)).toBe(kisa);
  });
});

describe("yavaş okuma", () => {
  it("cümleyi ikişer üçer kelimelik eşit gruplara böler", () => {
    expect(yavasParcalar("I am very tired today")).toEqual(["I am very", "tired today"]);
    expect(yavasParcalar("I am a teacher")).toEqual(["I am", "a teacher"]);
    expect(yavasParcalar("I would like to drink some water")).toEqual(["I would like", "to drink", "some water"]);
    expect(yavasParcalar("أنا طالب")).toEqual(["أنا طالب"]);
  });
  it("tek kelime asla tek başına okunmaz (cümle tek kelimeyse olduğu gibi)", () => {
    expect(yavasParcalar("I")).toEqual(["I"]);
    expect(yavasParcalar("I see")).toEqual(["I see"]);
    for (const c of ["I am tired", "Yes, I am", "I am tired, but I am happy.", "¿Estás  cansado hoy?"]) {
      expect(yavasParcalar(c).every((p) => p.includes(" "))).toBe(true);
    }
  });
  it("noktalamada bölünür, tek başına işaret atılır", () => {
    expect(yavasParcalar("I am tired, but I am happy.")).toEqual(["I am tired,", "but I", "am happy."]);
    expect(yavasParcalar("Ich lese – gern")).toEqual(["Ich lese gern"]);
    expect(yavasParcalar("Yes, I am")).toEqual(["Yes, I am"]);
  });
});

describe("seseUygun", () => {
  it("İngilizcede tek başına I küçük gönderilir (telefon 'capital I' demesin)", () => {
    expect(seseUygun("I", "en-US")).toBe("i");
    expect(seseUygun("I.", "en-GB")).toBe("i.");
    expect(seseUygun("I am", "en-US")).toBe("I am");
    expect(seseUygun("I", "es-ES")).toBe("I");
  });
});
