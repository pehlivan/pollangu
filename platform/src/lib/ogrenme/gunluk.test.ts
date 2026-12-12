import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { ilerlemeAnahtari } from "@/lib/icerik/yardimci";
import { bugunkuXp, bugunkuXpEkle, devamHedefi, gunlukOzet, gunNo, GUNLUK_HEDEF_YAPRAK, sulamaGunu } from "./gunluk";
import type { Ilerleme } from "./ilerleme";
import { cicekAnahtari, type CicekPuanlari } from "./cicekPuani";

const kalip = (ad: string) => ({
  grup: "G",
  kalip: ad,
  ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}` })),
});
const paket = {
  dil: "tr-en",
  seviyeler: [
    { ad: "Tohum", cef: "A1", kaliplar: [kalip("I am"), kalip("I can"), kalip("I will")] },
    { ad: "Filiz", cef: "A2", kaliplar: [kalip("I was")] },
  ],
} as unknown as PaketIskeleti;

const bitir = (done: Ilerleme["done"], lv: number, k: number, kac = 8, deger: number | 1 = 1) => {
  const p = paket.seviyeler[lv]!.kaliplar[k]!;
  p.ogeler.slice(0, kac).forEach((o) => (done[ilerlemeAnahtari(lv, p, o)] = deger));
};

/** Çiçeği dört beceriyle tam açtırır ("4 yaprak" kuralı). */
const actir = (puan: CicekPuanlari, lv: number, k: number) => {
  puan[cicekAnahtari(lv, paket.seviyeler[lv]!.kaliplar[k]!)] = "22222222.22222222.22222222.22222222";
};

describe("günlük hedef", () => {
  it("gün numarası yerel takvim gününe göre", () => {
    expect(gunNo(new Date(2026, 11, 11, 0, 5))).toBe(gunNo(new Date(2026, 11, 11, 23, 55)));
    expect(gunNo(new Date(2026, 11, 12, 0, 1)) - gunNo(new Date(2026, 11, 11, 23, 59))).toBe(1);
  });

  it("eski 1/true değerleri tarihsiz sayılır", () => {
    expect(sulamaGunu(1)).toBeNull();
    expect(sulamaGunu(true)).toBeNull();
    expect(sulamaGunu(20433)).toBe(20433);
  });

  it("yalnız bugün sulanan yapraklar hedefe sayılır", () => {
    const bugun = gunNo(new Date(2026, 11, 11));
    const done: Ilerleme["done"] = {};
    bitir(done, 0, 0, 8, bugun);
    bitir(done, 0, 1, 4, bugun - 1);
    bitir(done, 0, 2, 3, 1);
    const o = gunlukOzet({ xp: 0, done }, bugun);
    expect(o).toMatchObject({ yaprak: 8, hedef: GUNLUK_HEDEF_YAPRAK, cicek: 1, tamam: false });
    expect(o.oran).toBeCloseTo(8 / 24);
  });
});

describe("bugünkü XP", () => {
  it("aynı gün toplanır, yeni gün sıfırdan başlar", () => {
    let s = bugunkuXpEkle(undefined, 5, "2026-12-11");
    s = bugunkuXpEkle(s, 20, "2026-12-11");
    expect(bugunkuXp(s, "2026-12-11")).toBe(25);
    expect(bugunkuXp(s, "2026-12-12")).toBe(0);
    expect(bugunkuXpEkle(s, 10, "2026-12-12")).toEqual({ d: "2026-12-12", xp: 10 });
  });
});

describe("kaldığın yerden devam", () => {
  it("son çiçek bitmediyse ona döner", () => {
    const done: Ilerleme["done"] = {};
    bitir(done, 0, 0, 4);
    expect(devamHedefi(paket, { xp: 0, done }, { lv: 0, k: 0 })).toEqual({ lv: 0, k: 0 });
  });

  it("son çiçek açtıysa sıradaki açık çiçeğe geçer; yalnız bitirmek yetmez", () => {
    const done: Ilerleme["done"] = {};
    const puan: CicekPuanlari = {};
    bitir(done, 0, 0);
    expect(devamHedefi(paket, { xp: 0, done, puan }, { lv: 0, k: 0 })).toEqual({ lv: 0, k: 0 });
    actir(puan, 0, 0);
    expect(devamHedefi(paket, { xp: 0, done, puan }, { lv: 0, k: 0 })).toEqual({ lv: 0, k: 1 });
  });

  it("kayıt yoksa ilk çiçekten başlar; kilitli seviyeye geçmez", () => {
    const done: Ilerleme["done"] = {};
    const puan: CicekPuanlari = {};
    bitir(done, 0, 0);
    bitir(done, 0, 1);
    bitir(done, 0, 2, 4);
    actir(puan, 0, 0);
    actir(puan, 0, 1);
    expect(devamHedefi(paket, { xp: 0, done, puan })).toEqual({ lv: 0, k: 2 });
    bitir(done, 0, 2);
    actir(puan, 0, 2);
    expect(devamHedefi(paket, { xp: 0, done, puan }, { lv: 0, k: 2 })).toEqual({ lv: 1, k: 0 });
  });
});

describe("done birleştirme", () => {
  it("daha yeni sulama günü kalır, tarihsiz değer tarihi silmez", async () => {
    const { doneBirlestir } = await import("./ilerleme");
    expect(doneBirlestir({ a: 20430, b: 20433, c: 1 }, { a: 20433, b: 1, d: true })).toEqual({
      a: 20433,
      b: 20433,
      c: 1,
      d: true,
    });
  });
});
