import { describe, expect, it } from "vitest";
import { ISLEM_KAYDI_SAKLAMA_YIL, islemKaydiSiniri, profilKayitKimligi } from "./saklama";

describe("işlem kaydı saklama", () => {
  it("2 yıl; sınır tam 2 takvim yılı önce", () => {
    expect(ISLEM_KAYDI_SAKLAMA_YIL).toBe(2);
    expect(new Date(islemKaydiSiniri(Date.UTC(2026, 11, 25, 7))).toISOString()).toBe("2024-12-25T07:00:00.000Z");
  });
});

describe("profil görüntüleme kaydı", () => {
  it("aynı 10 dakikalık dilimde aynı kimlik, sonraki dilimde yeni kimlik", () => {
    const t = Date.UTC(2026, 11, 26, 10, 0, 0);
    expect(profilKayitKimligi("a", "u", t)).toBe(profilKayitKimligi("a", "u", t + 9 * 60 * 1000));
    expect(profilKayitKimligi("a", "u", t)).not.toBe(profilKayitKimligi("a", "u", t + 10 * 60 * 1000));
    expect(profilKayitKimligi("a", "u", t)).not.toBe(profilKayitKimligi("b", "u", t));
  });
});
