import { describe, expect, it } from "vitest";
import {
  ANI_AZAMI,
  CUMLE_SINIRI,
  aniEkle,
  aniOku,
  anilarBirlestir,
  anilarCoz,
  cicekAniAnahtari,
  rozetAniAnahtari,
} from "./ani";
import { rozetKaydiBirlestir, rozetKaydiCoz } from "./rozetKaydi";

describe("Anı mührü", () => {
  it("ekler ve okur: tarih, dil, cümle tek satırda", () => {
    const a = aniEkle(undefined, rozetAniAnahtari("ilk_isik"), "2026-12-20", "en", "I like\n  apples. ");
    expect(aniOku(a, "r:ilk_isik")).toEqual({ tarih: "2026-12-20", dil: "en", cumle: "I like apples." });
    expect(aniOku(a, "r:yok")).toBeNull();
    expect(cicekAniAnahtari("es", "0|G|Me gusta")).toBe("c:es:0|G|Me gusta");
  });

  it("aynı anahtarda yenisi geçer; uzun cümle kısalır; boş cümle ve bozuk tarih/dil eklenmez", () => {
    let a = aniEkle(undefined, "r:x", "2026-12-01", "en", "Old.");
    a = aniEkle(a, "r:x", "2026-12-20", "en", "New.");
    expect(aniOku(a, "r:x")?.cumle).toBe("New.");
    const uzun = aniOku(aniEkle(undefined, "r:u", "2026-12-20", "en", "a ".repeat(200)), "r:u")!.cumle;
    expect(uzun.length).toBe(CUMLE_SINIRI);
    expect(uzun.endsWith("…")).toBe(true);
    expect(aniEkle(a, "r:b", "2026-12-20", "en", "   ")).toBe(a);
    expect(aniEkle(a, "r:b", "20-12-2026", "en", "Hi.")).toBe(a);
    expect(aniEkle(a, "r:b", "2026-12-20", "EN!", "Hi.")).toBe(a);
  });

  it(`en fazla ${ANI_AZAMI} anı: en eskiler düşer`, () => {
    let a = {};
    for (let i = 0; i < ANI_AZAMI + 5; i++)
      a = aniEkle(
        a,
        `r:${i}`,
        `2026-${String(1 + Math.floor(i / 28)).padStart(2, "0")}-${String(1 + (i % 28)).padStart(2, "0")}`,
        "en",
        "Hi.",
      );
    expect(Object.keys(a)).toHaveLength(ANI_AZAMI);
    for (let i = 0; i < 5; i++) expect(aniOku(a, `r:${i}`)).toBeNull();
    expect(aniOku(a, `r:${ANI_AZAMI + 4}`)).not.toBeNull();
  });

  it("çözme bozuk değerleri atar; birleştirme yeni tarihliyi tutar", () => {
    expect(anilarCoz({ "r:a": "2026-12-20|en|Hi.", "r:b": 5, "r:c": "bozuk" })).toEqual({ "r:a": "2026-12-20|en|Hi." });
    expect(anilarCoz("x")).toBeUndefined();
    const b = anilarBirlestir(
      { "r:a": "2026-12-01|en|Eski.", "r:b": "2026-12-02|en|B." },
      { "r:a": "2026-12-20|en|Yeni." },
    );
    expect(b).toEqual({ "r:a": "2026-12-20|en|Yeni.", "r:b": "2026-12-02|en|B." });
  });

  it("rozet kaydında `a` alanı çözülür ve iki cihaz arasında birleşir", () => {
    const k = rozetKaydiCoz({ k: {}, a: { "r:a": "2026-12-20|en|Hi.", x: 1 } });
    expect(k.a).toEqual({ "r:a": "2026-12-20|en|Hi." });
    const b = rozetKaydiBirlestir(k, { k: {}, a: { "c:en:0|G|I like": "2026-12-19|en|I like tea." } });
    expect(Object.keys(b!.a!).sort()).toEqual(["c:en:0|G|I like", "r:a"]);
    expect(rozetKaydiCoz({ k: {} }).a).toBeUndefined();
  });
});
