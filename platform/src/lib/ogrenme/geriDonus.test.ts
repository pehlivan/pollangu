import { describe, expect, it } from "vitest";
import { geriDonusArasi, hatirlatmaDugmesiGosterilsinMi } from "./geriDonus";

describe("geri dönüş kartı", () => {
  it("3 gün ve fazlası ara verene gün sayısı", () => {
    expect(geriDonusArasi("2026-12-23", "2026-12-26")).toBe(3);
    expect(geriDonusArasi("2026-11-26", "2026-12-26")).toBe(30);
    expect(geriDonusArasi("2026-12-24", "2026-12-26")).toBe(null);
    expect(geriDonusArasi("2026-12-26", "2026-12-26")).toBe(null);
    expect(geriDonusArasi(undefined, "2026-12-26")).toBe(null);
    expect(geriDonusArasi("bozuk", "2026-12-26")).toBe(null);
  });
});

describe("Hatırlatmaları aç düğmesi", () => {
  const temel = { girisli: true, destek: "var", acik: false, izin: "default", red: null } as const;
  it("girişli, destekli, kapalı ve izin reddedilmemişse çıkar", () => {
    expect(hatirlatmaDugmesiGosterilsinMi(temel)).toBe(true);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, izin: "granted" })).toBe(true);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, red: { g: 100, n: 1 } })).toBe(true);
  });
  it("misafir, destek yok, zaten açık, izin reddedilmiş ya da iki kez 'Şimdi değil' demişse çıkmaz", () => {
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, girisli: false })).toBe(false);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, destek: "yok" })).toBe(false);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, destek: "ios-ana-ekran" })).toBe(false);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, acik: true })).toBe(false);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, izin: "denied" })).toBe(false);
    expect(hatirlatmaDugmesiGosterilsinMi({ ...temel, red: { g: 100, n: 2 } })).toBe(false);
  });
});
