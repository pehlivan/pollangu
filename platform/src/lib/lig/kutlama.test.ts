import { describe, expect, it } from "vitest";
import { haftaBasi, haftaKazananlari, haftaSirasi, type HaftaTablosu } from "./lig";
import { podyumAnahtari, podyumKutlamasi, podyumMetni } from "./kutlama";

const BUGUN = haftaBasi(20600) + 2; // bir çarşamba
const GECEN = haftaBasi(BUGUN) - 7;

describe("geçen haftanın kazananları", () => {
  const t: HaftaTablosu = {
    bas: GECEN,
    xp: new Map([
      ["serdar", 21808],
      ["erhan", 13583],
      ["berkan", 5939],
      ["mustafa", 1150],
    ]),
    degerler: [21808, 13583, 5939, 1150],
  };

  it("ilk 3, XP sırasıyla", () => {
    expect(haftaKazananlari(t)).toEqual([
      { uid: "serdar", xp: 21808, sira: 1 },
      { uid: "erhan", xp: 13583, sira: 2 },
      { uid: "berkan", xp: 5939, sira: 3 },
    ]);
  });

  it("haftaSirasi o haftanın XP'sini de verir", () => {
    expect(haftaSirasi(t, "erhan")).toEqual({ bas: GECEN, sira: 2, oyuncu: 4, xp: 13583 });
  });

  it("ilk 3'teyse kutlama, değilse yok", () => {
    const lig = [haftaSirasi(t, "serdar")];
    expect(podyumKutlamasi(lig, BUGUN)).toEqual({ bas: GECEN, sira: 1, xp: 21808, oyuncu: 4 });
    expect(podyumKutlamasi([haftaSirasi(t, "mustafa")], BUGUN)).toBeNull();
    expect(podyumKutlamasi([haftaSirasi(t, "yok")], BUGUN)).toBeNull();
    expect(podyumKutlamasi(null, BUGUN)).toBeNull();
  });

  it("yalnız geçen hafta sayılır; 3 kişiden küçük ligde kutlama yok", () => {
    const eski = { ...haftaSirasi(t, "serdar"), bas: GECEN - 7 };
    expect(podyumKutlamasi([eski], BUGUN)).toBeNull();
    expect(podyumKutlamasi([{ bas: GECEN, sira: 1, oyuncu: 2, xp: 50 }], BUGUN)).toBeNull();
  });

  it("metin sırayı, güneşi ve lig büyüklüğünü anar; anahtar haftaya bağlı", () => {
    const m = podyumMetni({ bas: GECEN, sira: 2, xp: 13583, oyuncu: 15 });
    expect(m.baslik).toContain("ikinci");
    expect(m.metin).toMatch(/13\.583 güneş/);
    expect(m.metin).toContain("15 kişilik");
    expect(podyumAnahtari(GECEN)).toBe(`p:${GECEN}`);
  });
});
