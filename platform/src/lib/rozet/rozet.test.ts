import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import {
  ROZETLER,
  anahtardanKimlik,
  isoHafta,
  kayitAnahtari,
  rozetAnahtari,
  rozetleriDenetle,
  type RozetVerisi,
} from "./rozet";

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
  it("51 rozet, 5'i kademeli", () => {
    expect(ROZETLER).toHaveLength(51);
    expect(ROZETLER.filter((b) => b.stages)).toHaveLength(5);
  });

  it("2000 rastgele durumda checkBadges ile aynı sonuç", () => {
    const r = rastgele(42);
    const n = (k: number) => Math.floor(r() * k);
    const gunler = [
      "2026-12-12",
      "2026-12-25",
      "2026-12-31",
      "2027-01-01",
      "2027-01-31",
      "2027-02-01",
      "2027-02-14",
      "2027-03-10",
      "2027-05-01",
      "2027-05-18",
      "2027-05-19",
      "2027-07-01",
      "2027-07-15",
      "2027-08-30",
    ];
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
        activeDates: [
          ...Array.from({ length: n(8) }, (_, j) => `${today.slice(0, 4)}-12-${25 + j}`),
          ...Array.from({ length: n(9) }, (_, j) => `2027-01-${String(20 + j).padStart(2, "0")}`),
        ],
        returnGapDays: n(10),
        weekRankFinal: n(8),
        weekPlayers: n(10),
        weekRankGain: n(6),
        weekActiveDays: n(8),
        pledgeKept: [{}, { "7": 1 }, { "14": 1 }, { "30": 1 }][n(4)],
      };
      for (const ne of [undefined, "ders_sonu", "pazartesi"] as const)
        expect(rozetleriDenetle(v, ne)).toEqual(kitaplik.checkBadges(v, ne ? { when: ne } : undefined));
    }
  });

  it("Kurucu Bahçıvan: 31 Ocak 2027'ye kadar 7 farklı gün; tarih geçince kazanılamaz", () => {
    const gunler = (n: number) => Array.from({ length: n }, (_, i) => `2027-01-${String(10 + i).padStart(2, "0")}`);
    const k = (today: string, activeDates: string[]) =>
      rozetleriDenetle({ today, activeDates }, "ders_sonu").includes("kurucu-bahcivan");
    expect(k("2027-01-16", gunler(7))).toBe(true);
    expect(k("2027-01-15", gunler(6))).toBe(false);
    expect(k("2027-01-31", [...gunler(6), "2027-01-31"])).toBe(true);
    expect(k("2027-02-01", [...gunler(6), "2027-02-01"])).toBe(false);
    expect(k("2027-02-05", gunler(10))).toBe(false);
  });

  it("özel günler: 12 Aralık doğum günü, 1 Mayıs, 19 Mayıs, 15 Temmuz, 30 Ağustos", () => {
    const gun = (today: string) => rozetleriDenetle({ today, todayFlowers: 1 }, "ders_sonu");
    expect(gun("2026-12-12")).toContain("pollangu-pastasi");
    expect(gun("2026-12-13")).not.toContain("pollangu-pastasi");
    expect(gun("2027-05-01")).toContain("dayanisma-cicegi");
    expect(gun("2027-05-19")).toEqual(expect.arrayContaining(["genc-filiz", "bayram-bahcesi"]));
    expect(gun("2027-07-15")).toContain("birlik-bahcesi");
    expect(gun("2027-08-30")).toContain("zafer-defnesi");
    expect(rozetleriDenetle({ today: "2027-08-30", todayFlowers: 0 })).not.toContain("zafer-defnesi");
  });

  it("Bahçe sözü rozetleri: tutulan sözün uzunluğuna göre, dile bağlı değil", () => {
    expect(rozetleriDenetle({ today: "2026-12-20", pledgeKept: { "7": 1 } }, "ders_sonu")).toContain("soz-7");
    expect(rozetleriDenetle({ today: "2026-12-20", pledgeKept: { "14": 1 } }, "ders_sonu")).toEqual(["soz-14"]);
    expect(rozetleriDenetle({ today: "2026-12-20", pledgeKept: { "30": 1 } }, "ders_sonu")).toEqual(["soz-30"]);
    expect(rozetleriDenetle({ today: "2026-12-20", pledgeKept: {} }, "ders_sonu")).toEqual([]);
    expect(kayitAnahtari("soz-14", new Date(2026, 11, 20), "ru")).toBe("soz-14");
  });

  it("dile bağlı rozetlerin anahtarında dil kodu", () => {
    const d = new Date(2026, 11, 16);
    expect(kayitAnahtari("seviye-tohum@2", d, "en")).toBe("en:seviye-tohum@2");
    expect(kayitAnahtari("ilk-buket", d, "ru")).toBe("ru:ilk-buket");
    expect(kayitAnahtari("gunesli-sabah", d, "ru")).toBe("gunesli-sabah");
    expect(kayitAnahtari("kelime-fidani", d, "ru")).toBe("kelime-fidani");
    expect(anahtardanKimlik("en:seviye-tohum@2")).toBe("seviye-tohum@2");
    expect(anahtardanKimlik("tam-hafta-2026-W51")).toBe("tam-hafta");
  });

  it("kayıt anahtarları aynı", () => {
    const d = new Date(2026, 11, 16);
    for (const id of ["ilk-cicek", "seviye-tohum@2", "tam-hafta", "aralik-kardeleni", "yilbasi-cicegi"])
      expect(rozetAnahtari(id, d)).toBe(kitaplik.badgeKey(id, d));
    expect(rozetAnahtari("tam-hafta", d)).toBe(`tam-hafta-${isoHafta(d)}`);
  });
});
