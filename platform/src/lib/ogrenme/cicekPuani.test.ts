import { describe, expect, it } from "vitest";
import { BECERI_XP } from "@/lib/uygulama/beceri";
import {
  PUAN_XP,
  bonusIsaretle,
  cicekAnahtari,
  cicekDurumu,
  onerilenBeceri,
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

describe("4 yaprak kuralı", () => {
  it("XP tablosu beceri.ts ile aynı", () => expect(PUAN_XP).toEqual(BECERI_XP));

  it("en fazla 400; eşikler 20/40/60/80, açma 280, tam 360", () => {
    const d = cicekDurumu(undefined, 0, kalip);
    expect(d.enFazla).toBe(400);
    expect(d.beceriler.map((b) => b.esik)).toEqual([20, 40, 60, 80]);
    expect([d.esik, d.tamEsik]).toEqual([280, 360]);
    expect(d.acti).toBe(false);
  });

  it("yalnız dinlemeyle çiçek açmaz", () => {
    const d = cicekDurumu(doldur(undefined, "listening", 8), 0, kalip);
    expect(d.toplam).toBe(40);
    expect(d.acti).toBe(false);
    expect(d.eksikBeceri?.beceri).toBe("reading");
  });

  it("her beceri yarıda ama toplam 200: açmaz", () => {
    let p = doldur(undefined, "listening", 4);
    p = doldur(p, "reading", 4);
    p = doldur(p, "writing", 4);
    p = doldur(p, "speaking", 4);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(200);
    expect(d.eksikBeceri).toBeNull();
    expect(d.acti).toBe(false);
    expect(onerilenBeceri(d)).toBe("speaking");
  });

  it("konuşma eksikse diğerleri tam olsa da açmaz", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 8);
    p = doldur(p, "speaking", 3);
    const d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(300);
    expect(d.acti).toBe(false);
    expect(d.eksikBeceri?.beceri).toBe("speaking");
  });

  it("dört beceri yeterli ve toplam ≥ 280: açar; ≥ 360 tam açar", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 6);
    p = doldur(p, "speaking", 4);
    let d = cicekDurumu(p, 0, kalip);
    expect(d.toplam).toBe(290);
    expect([d.acti, d.tam]).toEqual([true, false]);
    expect(onerilenBeceri(d)).toBeNull();
    p = doldur(p, "speaking", 8);
    p = doldur(p, "writing", 8);
    d = cicekDurumu(p, 0, kalip);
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

describe("konuşma çalışmıyorsa", () => {
  it("Konuşma yaprağı Yazma ile dolar; Yazma eşiği yine gerekir", () => {
    let p = doldur(undefined, "listening", 8);
    p = doldur(p, "reading", 8);
    p = doldur(p, "writing", 6);
    expect(cicekDurumu(p, 0, kalip).acti).toBe(false);
    const d = cicekDurumu(p, 0, kalip, { konusmaYok: true });
    expect(d.beceriler[3]).toMatchObject({ puan: 120, yerine: "writing", tamam: true });
    expect(d.toplam).toBe(40 + 80 + 90 + 120);
    expect(d.acti).toBe(true);
    // Yazma az ise açmaz
    const az = cicekDurumu(doldur(doldur(undefined, "listening", 8), "reading", 8), 0, kalip, { konusmaYok: true });
    expect(az.acti).toBe(false);
    expect(az.eksikBeceri?.beceri).toBe("writing");
  });
  it("gerçek konuşma puanı daha yüksekse o sayılır", () => {
    const p = doldur(doldur(undefined, "speaking", 8), "writing", 1);
    expect(cicekDurumu(p, 0, kalip, { konusmaYok: true }).beceriler[3]).toMatchObject({ puan: 160 });
    expect(cicekDurumu(p, 0, kalip, { konusmaYok: true }).beceriler[3]!.yerine).toBeUndefined();
  });
});
