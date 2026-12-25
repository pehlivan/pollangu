import { describe, expect, it } from "vitest";
import { ISLEM_KAYDI_SAKLAMA_YIL, islemKaydiSiniri } from "./saklama";

describe("işlem kaydı saklama", () => {
  it("2 yıl; sınır tam 2 takvim yılı önce", () => {
    expect(ISLEM_KAYDI_SAKLAMA_YIL).toBe(2);
    expect(new Date(islemKaydiSiniri(Date.UTC(2026, 11, 25, 7))).toISOString()).toBe("2024-12-25T07:00:00.000Z");
  });
});
