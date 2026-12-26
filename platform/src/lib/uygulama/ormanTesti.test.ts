import { describe, expect, it } from "vitest";
import { bosKayit, bulutBelgesi, kayitBirlestir, kayitCoz, oncedenCalisti, type Kayit } from "./kayit";
import {
  kursKodu,
  ormanCoz,
  ormanKartiGosterilsinMi,
  ormanTestiIsaretle,
  ormanTestiYapildi,
  sifirlanmisKayit,
} from "./ormanTesti";

const kayit = (k: Partial<Kayit> = {}): Kayit => ({ ...bosKayit(), ...k });

describe("Ormana gir: kurs başına bir kez", () => {
  it("kurs kodu ana-hedef", () => {
    expect(kursKodu("tr", "en")).toBe("tr-en");
    expect(kursKodu("en", "tr")).toBe("en-tr");
  });

  it("testi yapılan kurs işaretlenir, öbür kurslar etkilenmez", () => {
    const k = ormanTestiIsaretle(kayit(), "tr-es");
    expect(ormanTestiYapildi(k, "tr-es")).toBe(true);
    expect(ormanTestiYapildi(k, "tr-en")).toBe(false);
    expect(ormanTestiIsaretle(k, "tr-es").orman).toEqual(["tr-es"]);
  });

  it("eski sürümde testi yapan (placementAt) yapmış sayılır", () => {
    expect(ormanTestiYapildi(kayit({ placementAt: "2026-12-01T10:00:00Z" }), "tr-en")).toBe(true);
  });

  it("ilerlemesi olan ama testi yapmamış kullanıcıya Bahçe kartı çıkar; gizlenince çıkmaz", () => {
    const eski = kayit({ xp: 300, done: { "0|A|I will go": 1 } });
    expect(ormanKartiGosterilsinMi(eski, "tr-en", true, [])).toBe(true);
    expect(ormanKartiGosterilsinMi(eski, "tr-en", true, ["tr-en"])).toBe(false);
    expect(ormanKartiGosterilsinMi(eski, "tr-en", false, [])).toBe(false);
    expect(ormanKartiGosterilsinMi(ormanTestiIsaretle(eski, "tr-en"), "tr-en", true, [])).toBe(false);
  });

  it("sıfırlama her şeyi siler ama testi geri vermez", () => {
    const k = ormanTestiIsaretle(kayit({ xp: 500, done: { a: 1 }, placementLevel: 2 }), "tr-en");
    const s = sifirlanmisKayit(k)!;
    expect(s).toEqual({ ...bosKayit(), orman: ["tr-en"] });
    expect(ormanTestiYapildi(s, "tr-en")).toBe(true);
    expect(oncedenCalisti(s)).toBe(false); // karşılama yine çıkar
    expect(sifirlanmisKayit(kayit({ xp: 5 }))).toBeNull();
  });

  it("liste süzülür, bulut belgesine yazılır ve girişte birleşir", () => {
    expect(ormanCoz(["tr-en", "tr-en", "x", 3, "en-tr"])).toEqual(["tr-en", "en-tr"]);
    expect(ormanCoz([])).toBeUndefined();
    expect(kayitCoz({ xp: 0, done: {}, orman: ["tr-en", "bozuk"] })!.orman).toEqual(["tr-en"]);
    expect(bulutBelgesi(kayit({ orman: ["tr-en"] })).orman).toEqual(["tr-en"]);
    const b = kayitBirlestir(kayit({ orman: ["tr-es"] }), kayit({ orman: ["tr-en"] }));
    expect(b.orman?.sort()).toEqual(["tr-en", "tr-es"]);
  });
});
