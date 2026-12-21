import { describe, expect, it } from "vitest";
import { SILINEN_ALT_KOLEKSIYONLAR, silinecekYerelAnahtarlar, silmeOnayiGecerli } from "./silme";

describe("hesap silme", () => {
  it("onay kelimesi büyük/küçük harf ve İ/I farkı gözetmez", () => {
    for (const s of ["SİL", "sil", "Sil", " SIL ", "sİl"]) expect(silmeOnayiGecerli(s)).toBe(true);
    for (const s of ["", "si", "SİLL", "evet", null, undefined]) expect(silmeOnayiGecerli(s)).toBe(false);
  });

  it("yalnız Pollangu'nun yerel anahtarları silinir", () => {
    expect(
      silinecekYerelAnahtarlar(["pollangu", "pollangu-sahip", "pl-ozet-goruldu", "firebase:authUser", "baska"]),
    ).toEqual(["pollangu", "pollangu-sahip", "pl-ozet-goruldu"]);
  });

  it("Firestore kuralındaki bütün alt koleksiyonlar silinenler listesinde", async () => {
    const { readFileSync } = await import("node:fs");
    const kural = readFileSync(new URL("../../../firestore.rules", import.meta.url), "utf8");
    const altlar = [...kural.matchAll(/^ {6}match \/(\w+)\/\{belge\}/gm)].map((m) => m[1]);
    expect(altlar.length).toBeGreaterThan(0);
    expect([...SILINEN_ALT_KOLEKSIYONLAR].sort()).toEqual(altlar.sort());
  });
});
