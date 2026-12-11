import { describe, expect, it } from "vitest";
import {
  BULUT_ALANLARI,
  bosKayit,
  bulutBelgesi,
  kayitBirlestir,
  kayitOku,
  yedekKodu,
  yedektenYukle,
  type Kayit,
} from "./kayit";
import { SEVIYE_TESTI, testSeviyesi } from "./seviyeTesti";
import { karistir, satirlaraBol, yaprakSirasi } from "./yardimci";

describe("kayıt", () => {
  it("boş ya da bozuk depoda boş kayıt döner", () => {
    expect(kayitOku(null)).toEqual(bosKayit());
    expect(kayitOku("{bozuk")).toEqual(bosKayit());
    expect(kayitOku('{"xp":"çok"}')).toEqual(bosKayit());
  });
  it("eski sitenin kaydını alanlarıyla birlikte okur", () => {
    const eski = { xp: 40, lang: "en", done: { "0|G|I know": 1 }, guest: 1, streak: { n: 2, last: "2026-12-09" } };
    expect(kayitOku(JSON.stringify(eski))).toEqual(eski);
  });
  it("geçersiz beceri modunu atar", () => {
    expect(kayitOku('{"xp":0,"done":{},"mode":"uçmak"}').mode).toBeUndefined();
  });
});

describe("yedek kodu", () => {
  const k: Kayit = { ...bosKayit(), xp: 30, done: { a: 1 }, profile: { u: "Çağrı Işık" } };
  it("gidiş-dönüş aynı kaydı verir (Türkçe karakterlerle)", () => {
    expect(yedektenYukle(yedekKodu(k))).toEqual(k);
  });
  it("eski sitenin ürettiği kodla aynıdır", () => {
    const eskiKod = Buffer.from(JSON.stringify(k), "utf8").toString("base64");
    expect(yedekKodu(k)).toBe(eskiKod);
  });
  it("geçersiz kodu reddeder", () => {
    expect(yedektenYukle("bu bir kod değil")).toBeNull();
    expect(yedektenYukle(btoa('{"xp":1}'))).toBeNull();
  });
});

describe("seviye testi", () => {
  it("10 soru, seçimli soruların cevabı geçerli", () => {
    expect(SEVIYE_TESTI).toHaveLength(10);
    for (const s of SEVIYE_TESTI) if (s.tur === "secim") expect(s.secenekler[s.cevap]).toBeDefined();
  });
  it.each([
    [0, 0],
    [2, 0],
    [3, 1],
    [6, 2],
    [8, 3],
    [10, 4],
  ])("%i puan → seviye %i", (p, s) => expect(testSeviyesi(p)).toBe(s));
});

describe("yardımcılar", () => {
  it("yaprak sırası tepeden iki yana açılır", () => {
    expect(yaprakSirasi(8)).toEqual([0, 1, 7, 2, 6, 3, 5, 4]);
    expect(yaprakSirasi(5)).toEqual([0, 1, 4, 2, 3]);
    expect(new Set(yaprakSirasi(9)).size).toBe(9);
  });
  it("karıştırma aynı öğeleri korur", () => {
    expect(karistir([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
  it("satırlara böler", () => {
    expect(satirlaraBol("I would like to", 8)).toEqual(["I would", "like to"]);
    expect(satirlaraBol("I", 8)).toEqual(["I"]);
  });
});

describe("bulut eşitleme", () => {
  it("birleştirmede tamamlananlar birleşir, xp büyük olan, bulut alanları öncelikli", () => {
    const yerel = { ...bosKayit(), xp: 50, done: { a: 1 }, guest: 1 as const, profile: { u: "Misafir" } };
    const bulut = { ...bosKayit(), xp: 30, done: { b: 1 }, profile: { u: "Mustafa" }, last: { lv: 1, k: 2 } };
    const s = kayitBirlestir(yerel, bulut);
    expect(s.done).toEqual({ a: 1, b: 1 });
    expect(s.xp).toBe(50);
    expect(s.profile).toEqual({ u: "Mustafa" });
    expect(s.last).toEqual({ lv: 1, k: 2 });
    expect(s.guest).toBe(1);
  });

  it("bulut boşsa yerel kayıt olduğu gibi kalır", () => {
    const yerel = { ...bosKayit(), xp: 5, done: { a: 1 } };
    expect(kayitBirlestir(yerel, null)).toBe(yerel);
  });

  it("seri: daha yeni olan, aynı günse uzun olan; seviye testi en yüksek olan", () => {
    const a = { ...bosKayit(), streak: { n: 9, last: "2026-12-01" }, placementLevel: 3 };
    const b = { ...bosKayit(), streak: { n: 2, last: "2026-12-10" }, placementLevel: 1 };
    expect(kayitBirlestir(a, b).streak).toEqual({ n: 2, last: "2026-12-10" });
    expect(kayitBirlestir(a, b).placementLevel).toBe(3);
    const c = { ...bosKayit(), streak: { n: 5, last: "2026-12-10" } };
    expect(kayitBirlestir(b, c).streak).toEqual({ n: 5, last: "2026-12-10" });
  });

  it("bulut belgesi yalnız izinli alanları taşır, xp tam sayı olur", () => {
    const k = { ...bosKayit(), xp: 12.6, done: { a: 1 }, mode: undefined, bilinmeyen: 1 } as never;
    const d = bulutBelgesi(k);
    expect(d).toEqual({ xp: 13, done: { a: 1 }, lang: "en" });
    expect(BULUT_ALANLARI).toContain("profile");
  });
});
