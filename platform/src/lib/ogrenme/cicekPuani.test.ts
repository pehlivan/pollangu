import { describe, expect, it } from "vitest";
import { BECERI_XP } from "@/lib/uygulama/beceri";
import {
  PUAN_XP,
  bonusIsaretle,
  cicekAnahtari,
  cicekDurumu,
  onerilenBeceri,
  yarimaUlasiyorMu,
  puanBirlestir,
  puanlarCoz,
  sonucYaz,
  type CicekPuanlari,
  type CumleSonucu,
  type PuanBecerisi,
} from "./cicekPuani";

const kalip = {
  grup: "G",
  kalip: "I am",
  ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}`, ceviri: `t${i}` })),
};
/** `adet` cümleyi bu becerideki sonuçla doldurur. */
const doldur = (p: CicekPuanlari | undefined, b: PuanBecerisi, adet: number, s: CumleSonucu = 2) => {
  let o = p;
  for (let i = 0; i < adet; i++) o = sonucYaz(o, 0, kalip, i, b, s);
  return o!;
};

describe("çiçek puanı kuralı (toplam ≥ 280)", () => {
  it("XP tablosu beceri.ts ile aynı", () => expect(PUAN_XP).toEqual(BECERI_XP));

  it("en fazla 400; açma 280, tam 360", () => {
    const d = cicekDurumu(undefined, 0, kalip);
    expect(d.enFazla).toBe(400);
    expect(d.beceriler.map((b) => b.enFazla)).toEqual([40, 80, 120, 160]);
    expect([d.esik, d.tamEsik]).toEqual([280, 360]);
    expect(d.acti).toBe(false);
    expect(onerilenBeceri(d)).toBe("listening");
  });

  it("yalnız dinlemeyle çiçek açmaz; sıradaki öneri Okuma", () => {
    const d = cicekDurumu(doldur(undefined, "listening", 8), 0, kalip);
    expect(d.toplam).toBe(40);
    expect(d.acti).toBe(false);
    expect(d.beceriler[0]!.tamam).toBe(true);
    expect(onerilenBeceri(d)).toBe("reading");
  });

  it("toplam 279 açmaz, 280 açar: hangi beceriden geldiği fark etmez", () => {
    // Dinleme 5 + Okuma 50 + Yazma 120 + Konuşma 100 = 275 → açmaz
    let p = doldur(undefined, "listening", 1);
    p = doldur(p, "reading", 5);
    p = doldur(p, "writing", 8);
    p = doldur(p, "speaking", 5);
    expect(cicekDurumu(p, 0, kalip).toplam).toBe(275);
    expect(cicekDurumu(p, 0, kalip).acti).toBe(false);
    // + bir dinleme cümlesi = 280 → açar (dinleme 10/40, yarısının altında olsa da)
    p = doldur(p, "listening", 2);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(280);
    expect([d.acti, d.tam]).toEqual([true, false]);
    expect(onerilenBeceri(d)).toBeNull();
  });

  it("konuşma yarının altında ama toplam 310: açar", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 8);
    p = doldur(p, "speaking", 3);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(300);
    expect(d.acti).toBe(true);
  });

  it("konuşmasız en fazla 240: konuşma yine gerekir", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 8);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(240);
    expect(d.acti).toBe(false);
    expect(onerilenBeceri(d)).toBe("speaking");
  });

  it("≥ 360 tam açar, bonus bir kez", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 8);
    p = doldur(p, "speaking", 6);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(360);
    expect([d.acti, d.tam, d.bonusVerildi]).toEqual([true, true, false]);
    expect(cicekDurumu(bonusIsaretle(p, 0, kalip), 0, kalip).bonusVerildi).toBe(true);
  });

  it("ikinci denemede doğru yarım puan; kötü sonuç iyiyi silmez", () => {
    let p = sonucYaz(undefined, 0, kalip, 0, "listening", 1);
    expect(cicekDurumu(p, 0, kalip).beceriler[0]!.puan).toBe(3);
    p = sonucYaz(p, 0, kalip, 0, "listening", 2);
    expect(cicekDurumu(p, 0, kalip).beceriler[0]!.puan).toBe(5);
    expect(sonucYaz(p, 0, kalip, 0, "listening", 1)).toBe(p);
  });

  it("saklanan biçim kısa ve okunur", () => {
    const p = doldur(sonucYaz(undefined, 0, kalip, 1, "speaking", 1), "listening", 2);
    expect(p[cicekAnahtari(0, kalip)]).toBe("22000000.00000000.00000000.01000000");
  });

  it("cihazlar birleşince her cümlede en iyisi kalır", () => {
    const a = doldur(undefined, "listening", 2, 1);
    const b = bonusIsaretle(doldur(undefined, "reading", 1), 0, kalip);
    const c = puanBirlestir(a, { ...b, [cicekAnahtari(0, kalip)]: "21000000.20000000.00000000.00000000!" })!;
    expect(c[cicekAnahtari(0, kalip)]).toBe("21000000.20000000.00000000.00000000!");
  });

  it("bozuk değerler atılır", () => {
    expect(puanlarCoz({ a: "2.1!", b: 3, c: "x" })).toEqual({ a: "2.1!" });
    expect(puanlarCoz("x")).toBeUndefined();
  });
});

describe("her beceride 4 doğru kuralı (2026-12-23)", () => {
  it("her beceride 4 doğru: toplam 200 ile açar (tam değil)", () => {
    let p = doldur(undefined, "listening", 4);
    p = doldur(p, "reading", 4);
    p = doldur(p, "writing", 4);
    p = doldur(p, "speaking", 4);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(200);
    expect(d.acmaYaprak).toBe(4);
    expect(d.beceriler.map((b) => [b.dogru, b.yarim])).toEqual([
      [4, true],
      [4, true],
      [4, true],
      [4, true],
    ]);
    expect([d.acti, d.tam]).toEqual([true, false]);
  });
  it("ikinci denemedeki doğru da sayılır (puan 200'ün altında kalsa da)", () => {
    let p = doldur(undefined, "listening", 4, 1);
    p = doldur(p, "reading", 4, 1);
    p = doldur(p, "writing", 4);
    p = doldur(p, "speaking", 4);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBeLessThan(200);
    expect(d.acti).toBe(true);
  });
  it("bir beceri 3'te kalırsa açmaz; öneri o beceri", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 3);
    p = doldur(p, "writing", 4);
    p = doldur(p, "speaking", 4);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.acti).toBe(false);
    expect(d.yarimEksik?.beceri).toBe("reading");
    expect(onerilenBeceri(d)).toBe("reading");
  });
  it("eski kural da geçerli: Dinlemesiz toplam ≥ 280 açar", () => {
    let p = doldur(undefined, "reading", 8);
    p = doldur(p, "writing", 8);
    p = doldur(p, "speaking", 8);
    expect(cicekDurumu(p, 0, kalip).acti).toBe(true);
  });
  it("konuşma tanıma yoksa Konuşma'nın 4'ü Yazma'dan sayılır", () => {
    let p = doldur(undefined, "listening", 4);
    p = doldur(p, "reading", 4);
    p = doldur(p, "writing", 4);
    expect(cicekDurumu(p, 0, kalip).acti).toBe(false);
    expect(cicekDurumu(p, 0, kalip, { konusmaYok: true }).acti).toBe(true);
  });
  it("ara ekran: becerinin 4. doğrusu ilk kez gelince", () => {
    const p = doldur(undefined, "reading", 3);
    expect(yarimaUlasiyorMu(p, 0, kalip, "reading", 5)).toBe(true);
    expect(yarimaUlasiyorMu(p, 0, kalip, "reading", 1)).toBe(false);
    expect(yarimaUlasiyorMu(p, 0, kalip, "writing", 0)).toBe(false);
    expect(yarimaUlasiyorMu(doldur(p, "reading", 4), 0, kalip, "reading", 6)).toBe(false);
  });
});

describe("konuşma çalışmıyorsa", () => {
  it("Konuşma yaprağı Yazma ile dolar; Yazma çalışılmadan dolmaz", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 6);
    expect(cicekDurumu(p, 0, kalip).acti).toBe(false);
    const d = cicekDurumu(p, 0, kalip, { konusmaYok: true });
    expect(d.beceriler[3]).toMatchObject({ puan: 120, yerine: "writing" });
    expect(d.toplam).toBe(40 + 80 + 90 + 120);
    expect(d.acti).toBe(true);
    // Yazma yoksa açmaz
    const az = cicekDurumu(doldur(doldur(undefined, "listening", 8), "reading", 8), 0, kalip, { konusmaYok: true });
    expect(az.acti).toBe(false);
    expect(onerilenBeceri(az)).toBe("writing");
  });
  it("gerçek konuşma puanı daha yüksekse o sayılır", () => {
    const p = doldur(doldur(undefined, "speaking", 8), "writing", 1);
    expect(cicekDurumu(p, 0, kalip, { konusmaYok: true }).beceriler[3]).toMatchObject({ puan: 160 });
    expect(cicekDurumu(p, 0, kalip, { konusmaYok: true }).beceriler[3]!.yerine).toBeUndefined();
  });
});
