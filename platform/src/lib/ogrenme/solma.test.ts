import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { ilerlemeAnahtari, tamCumle } from "@/lib/icerik/yardimci";
import type { Ilerleme } from "./ilerleme";
import { cicekTazeligi, SOLMA_GUN, SUSAMA_GUN, susayanCicekler, susayanSayisi, tazelik } from "./solma";

const kalip = (ad: string, grup = `G ${ad}`) => ({
  grup,
  kalip: ad,
  ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}` })),
});
const paket = {
  dil: "tr-en",
  seviyeler: [
    { ad: "Tohum", cef: "A1", kaliplar: [kalip("I am", "Flower 01 | Kendini tanıt"), kalip("I can"), kalip("I will")] },
    { ad: "Filiz", cef: "A2", kaliplar: [kalip("I was")] },
  ],
} as unknown as PaketIskeleti;

const BUGUN = 20_800;

/** Çiçeğin yapraklarını verilen günlerle doldurur. */
const sula = (done: Ilerleme["done"], lv: number, k: number, gunler: (number | 1)[]) => {
  const p = paket.seviyeler[lv]!.kaliplar[k]!;
  p.ogeler.forEach((o, i) => {
    if (gunler[i] !== undefined) done[ilerlemeAnahtari(lv, p, o)] = gunler[i]!;
  });
};

describe("tazelik", () => {
  it("yaprakların yarısının sulandığı en yakın güne bakar", () => {
    const g = [BUGUN, BUGUN, BUGUN, BUGUN - 2, BUGUN - 30, BUGUN - 30, BUGUN - 30, BUGUN - 30];
    expect(tazelik(g, BUGUN)).toEqual({ durum: "taze", gecen: 2 });
  });

  it("eşiklerde susar ve solar", () => {
    const hepsi = (gun: number) => Array<number>(8).fill(gun);
    expect(tazelik(hepsi(BUGUN - SUSAMA_GUN + 1), BUGUN)!.durum).toBe("taze");
    expect(tazelik(hepsi(BUGUN - SUSAMA_GUN), BUGUN)!.durum).toBe("susadi");
    expect(tazelik(hepsi(BUGUN - SOLMA_GUN + 1), BUGUN)!.durum).toBe("susadi");
    expect(tazelik(hepsi(BUGUN - SOLMA_GUN), BUGUN)!.durum).toBe("soldu");
  });

  it("yarısından azının tarihi biliniyorsa değerlendirmez", () => {
    expect(tazelik([BUGUN - 40, BUGUN - 40, BUGUN - 40, null, null, null, null, null], BUGUN)).toBeNull();
    expect(tazelik([BUGUN - 40, BUGUN - 40, BUGUN - 40, BUGUN - 40, null, null, null, null], BUGUN)!.durum).toBe(
      "soldu",
    );
  });
});

describe("cicekTazeligi / susayanCicekler", () => {
  it("tamamlanmamış çiçek solmaz", () => {
    const done: Ilerleme["done"] = {};
    sula(done, 0, 0, Array(7).fill(BUGUN - 40));
    expect(cicekTazeligi({ xp: 0, done }, 0, paket.seviyeler[0]!.kaliplar[0]!, BUGUN)).toBeNull();
  });

  it("eski kayıt (tarihsiz) solmaz", () => {
    const done: Ilerleme["done"] = {};
    sula(done, 0, 0, Array(8).fill(1));
    expect(cicekTazeligi({ xp: 0, done }, 0, paket.seviyeler[0]!.kaliplar[0]!, BUGUN)).toBeNull();
  });

  it("ilk seviyede eski anahtar biçimini (yalnız cümle) de okur", () => {
    const p = paket.seviyeler[0]!.kaliplar[1]!;
    const done = Object.fromEntries(p.ogeler.map((o) => [tamCumle(p, o), BUGUN - 10]));
    expect(cicekTazeligi({ xp: 0, done }, 0, p, BUGUN)).toEqual({ durum: "susadi", gecen: 10 });
  });

  it("en uzun süredir sulanmayanı başa koyar, taze olanı göstermez", () => {
    const done: Ilerleme["done"] = {};
    sula(done, 0, 0, Array(8).fill(BUGUN - 8));
    sula(done, 0, 1, Array(8).fill(BUGUN - 1));
    sula(done, 1, 0, Array(8).fill(BUGUN - 25));
    expect(susayanCicekler(paket, { xp: 0, done }, BUGUN)).toEqual([
      { lv: 1, k: 0, durum: "soldu", gecen: 25 },
      { lv: 0, k: 0, durum: "susadi", gecen: 8 },
    ]);
  });

  it("yapraklarının yarısını sulamak çiçeği canlandırır", () => {
    const done: Ilerleme["done"] = {};
    sula(done, 0, 0, [BUGUN, BUGUN, BUGUN, ...Array<number>(5).fill(BUGUN - 30)]);
    expect(cicekTazeligi({ xp: 0, done }, 0, paket.seviyeler[0]!.kaliplar[0]!, BUGUN)!.durum).toBe("soldu");
    sula(done, 0, 0, [BUGUN, BUGUN, BUGUN, BUGUN]);
    expect(cicekTazeligi({ xp: 0, done }, 0, paket.seviyeler[0]!.kaliplar[0]!, BUGUN)!.durum).toBe("taze");
  });
});

describe("susayanSayisi (paketsiz, sunucu)", () => {
  it("anahtarları çiçeğe göre gruplar (grup başlığında | olsa da) ve paketle aynı sonucu verir", () => {
    const done: Ilerleme["done"] = {};
    sula(done, 0, 0, Array(8).fill(BUGUN - 8)); // grup "Flower 01 | Kendini tanıt"
    sula(done, 0, 1, Array(8).fill(BUGUN - 1));
    sula(done, 1, 0, Array(8).fill(BUGUN - 25));
    sula(done, 0, 2, Array(5).fill(BUGUN - 40)); // tamamlanmamış
    done["I am w1"] = 1; // eski biçim
    expect(susayanSayisi(done, BUGUN)).toBe(2);
    expect(susayanSayisi(done, BUGUN)).toBe(susayanCicekler(paket, { xp: 0, done }, BUGUN).length);
    expect(susayanSayisi(undefined, BUGUN)).toBe(0);
  });
});
