import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { ROZETLER, ROZET_AYARI, isoHafta, rozetAnahtari, rozetleriDenetle, type RozetVerisi } from "./rozet";

const require = createRequire(import.meta.url);
type Kitaplik = {
  CONFIG: { pollanguBirthday: string | null };
  checkBadges: (s: RozetVerisi, o?: { when?: string }) => string[];
  badgeKey: (id: string, d?: Date) => string;
};
const kitaplik = require("../../../icerik/kaynak/pollangu-rozetler.js") as Kitaplik;

/** Belirlenimli sahte rastgele (her çalıştırmada aynı). */
function rastgele(tohum: number) {
  return () => (tohum = (tohum * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
}

describe("rozet kuralları kitaplıkla birebir aynı", () => {
  it("43 rozet, 5'i kademeli", () => {
    expect(ROZETLER).toHaveLength(43);
    expect(ROZETLER.filter((b) => b.stages)).toHaveLength(5);
  });

  it("2000 rastgele durumda checkBadges ile aynı sonuç", () => {
    const r = rastgele(42);
    const n = (k: number) => Math.floor(r() * k);
    const gunler = ["2026-12-25", "2026-12-31", "2027-01-01", "2027-02-14", "2027-03-10", "2027-05-18", "2027-07-01"];
    for (let i = 0; i < 2000; i++) {
      const today = gunler[n(gunler.length)]!;
      const v: RozetVerisi = {
        today,
        totalXp: n(60000),
        streakDays: n(400),
        flowersBloomed: n(460),
        levelFlowers: { tohum: n(91), filiz: n(91), cicek: n(91), agac: n(91), orman: n(91) },
        todayFlowers: n(5),
        goalStreakDays: n(10),
        vocabCount: n(1200),
        lessonsCompleted: n(3),
        monthActiveDays: n(31),
        monthXp: n(6000),
        monthFlowers: n(15),
        activeDates: Array.from({ length: n(8) }, (_, j) => `${today.slice(0, 4)}-12-${25 + j}`),
        returnGapDays: n(10),
        weekRankFinal: n(8),
        weekPlayers: n(10),
        weekRankGain: n(6),
        weekActiveDays: n(8),
      };
      for (const ne of [undefined, "ders_sonu", "pazartesi"] as const)
        expect(rozetleriDenetle(v, ne)).toEqual(kitaplik.checkBadges(v, ne ? { when: ne } : undefined));
    }
  });

  it("doğum günü rozeti ayar boşken kapalı", () => {
    const v = { today: "2027-03-15", todayFlowers: 1 };
    expect(rozetleriDenetle(v)).not.toContain("pollangu-pastasi");
    ROZET_AYARI.pollanguBirthday = "03-15";
    kitaplik.CONFIG.pollanguBirthday = "03-15";
    expect(rozetleriDenetle(v)).toContain("pollangu-pastasi");
    expect(rozetleriDenetle(v)).toEqual(kitaplik.checkBadges(v));
    ROZET_AYARI.pollanguBirthday = null;
    kitaplik.CONFIG.pollanguBirthday = null;
  });

  it("kayıt anahtarları aynı", () => {
    const d = new Date(2026, 11, 16);
    for (const id of ["ilk-cicek", "seviye-tohum@2", "tam-hafta", "aralik-kardeleni", "yilbasi-cicegi"])
      expect(rozetAnahtari(id, d)).toBe(kitaplik.badgeKey(id, d));
    expect(rozetAnahtari("tam-hafta", d)).toBe(`tam-hafta-${isoHafta(d)}`);
  });
});
