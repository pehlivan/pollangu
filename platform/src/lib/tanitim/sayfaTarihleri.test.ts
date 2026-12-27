import { describe, expect, it } from "vitest";
import { KALIP_SAYFALI_DILLER } from "./kalipAdresleri";
import { SAYFA_TARIHLERI, sayfaTarihi } from "./sayfaTarihleri";

const gunler = [
  SAYFA_TARIHLERI.anaSayfa,
  SAYFA_TARIHLERI.dilSayfalari,
  SAYFA_TARIHLERI.yds,
  SAYFA_TARIHLERI.gizlilik,
  ...Object.values(SAYFA_TARIHLERI.kalipSayfalari),
  ...Object.values(SAYFA_TARIHLERI.kalipZengin),
];

describe("sayfa tarihleri (sitemap lastmod)", () => {
  it("geçerli YYYY-AA-GG ve gelecekte değil", () => {
    for (const g of gunler) {
      expect(g).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const t = sayfaTarihi(g)!;
      expect(Number.isNaN(t.getTime())).toBe(false);
      expect(t.getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it("kalıp sayfası yayında olan her dilin tarihi var", () => {
    for (const kod of KALIP_SAYFALI_DILLER) expect(SAYFA_TARIHLERI.kalipSayfalari[kod]).toBeDefined();
  });
});
