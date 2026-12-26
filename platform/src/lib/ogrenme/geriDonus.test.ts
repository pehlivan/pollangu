import { describe, expect, it } from "vitest";
import { geriDonusArasi } from "./geriDonus";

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
