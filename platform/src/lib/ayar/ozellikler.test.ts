import { describe, expect, it } from "vitest";
import { OZELLIKLER, ozellikAcik, type OzellikAdi } from "./ozellikler";

describe("Özellik anahtarları", () => {
  it("bu fazın parçaları açık gelir, hepsi herkes için (ücretli katman yok)", () => {
    for (const ad of [
      "petekOlgunlasma",
      "aniMuhru",
      "viziIgnesi",
      "nazikCanlandirma",
      "golgeLig",
      "celdiriciAvi",
      "toeflBahcesi",
      "toeflGeriBildirim",
    ] as const)
      expect(ozellikAcik(ad)).toBe(true);
    for (const o of Object.values(OZELLIKLER)) {
      expect(o.katman).toBe("herkes");
      expect(o.aciklama.length).toBeGreaterThan(10);
    }
  });

  it("bilinmeyen ad kapalı sayılır", () => {
    expect(ozellikAcik("yok" as OzellikAdi)).toBe(false);
  });
});
