import { describe, expect, it } from "vitest";
import { okunusDuzeni, okunusModu, okunusParcalari, tanismaVarMi } from "./tanisma";

const html = (m: string, d: string) =>
  okunusParcalari(m, d)
    .map((p) => (p.vurgu ? `<b>${p.t}</b>` : p.t))
    .join("");

describe("okunuş", () => {
  it("Rusçada vurgulu büyük ünlü küçük ve kalın, Türkçe kuralıyla", () => {
    expect(html("tUrtsıi", "ru")).toBe("t<b>u</b>rtsıi");
    expect(html("uçİtel", "ru")).toBe("uç<b>i</b>tel");
    expect(html("ya iz tUrtsıi", "ru")).toBe("ya iz t<b>u</b>rtsıi");
    // Büyük I noktasız ı olur, asla i değil
    expect(html("bIl", "ru")).toBe("b<b>ı</b>l");
  });
  it("Arapçada olduğu gibi kalır (cümle başı büyük)", () => {
    expect(html("Anâ tâlib", "ar")).toBe("Anâ tâlib");
  });
  it("tanışma yalnız Rusça ve Arapça", () => {
    expect(["ru", "ar", "en", "es", "de", "fr", "it"].filter(tanismaVarMi)).toEqual(["ru", "ar"]);
  });
  it("mod ve yerleşim", () => {
    expect(["ru", "ar", "fr", "en", "es", "it", "de"].map(okunusModu)).toEqual([
      "tam",
      "tam",
      "yok",
      "yok",
      "yok",
      "yok",
      "yok",
    ]);
    expect(okunusDuzeni("ru", 0, 0, "chip")).toBe("onde");
    expect(okunusDuzeni("ru", 0, 29, "chip")).toBe("onde");
    expect(okunusDuzeni("ar", 0, 30, "chip")).toBe("esit");
    expect(okunusDuzeni("ru", 1, 0, "chip")).toBe("basili");
    expect(okunusDuzeni("ru", 1, 0, "konusma")).toBe("basili");
    expect(okunusDuzeni("ru", 3, 0, "chip")).toBe("basili");
    expect(okunusDuzeni("ru", 3, 0, "konusma")).toBe("yazi");
    expect(okunusDuzeni("en", 0, 0, "chip")).toBe("yok");
  });
});
