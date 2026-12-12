import { describe, expect, it } from "vitest";
import type { DersPaketi } from "@/lib/icerik/sema";
import { ilerlemeAnahtari } from "@/lib/icerik/yardimci";
import { cicekAnahtari } from "./cicekPuani";
import {
  asama,
  bosIlerleme,
  eskiIlerlemeyiTemizle,
  ilerlemeBirlestir,
  kalipAcikMi,
  ogeBittiMi,
  seriGuncelle,
  seviyeAcikMi,
  type Ilerleme,
} from "./ilerleme";

const oge = (n: number) => Array.from({ length: n }, (_, i) => ({ kelime: `w${i}`, ceviri: `t${i}` }));
const paket: DersPaketi = {
  surum: 1,
  kaynakDil: "tr",
  hedefDil: "en",
  seviyeler: [
    {
      ad: "Tohum",
      cef: "A1",
      kaliplar: [
        { grup: "G", kalip: "I", ogeler: oge(4) },
        { grup: "G", kalip: "You", ogeler: oge(6) },
      ],
    },
    { ad: "Filiz", cef: "A2", kaliplar: [{ grup: "F1 | X", kalip: "We", ogeler: oge(8) }] },
    {
      ad: "Çiçek",
      cef: "B1",
      kaliplar: [
        { grup: "Flower 01 | Geçmişi anlat", kalip: "Last year I", ogeler: oge(8) },
        { grup: "Flower 02 | Geçmişte sorular", kalip: "What did you", ogeler: oge(8) },
        { grup: "Flower 03 | Geçmişte sorular", kalip: "Where did you", ogeler: oge(8) },
      ],
    },
  ],
};
const bitir = (il: Ilerleme, sv: number, ki: number, adet: number) => {
  const k = paket.seviyeler[sv]!.kaliplar[ki]!;
  k.ogeler.slice(0, adet).forEach((o) => (il.done[ilerlemeAnahtari(sv, k, o)] = 1));
  return il;
};

describe("kilit kuralları", () => {
  it("ilk seviye ve ilk kalıp her zaman açık", () => {
    expect(seviyeAcikMi(paket, bosIlerleme(), 0)).toBe(true);
    expect(kalipAcikMi(paket, bosIlerleme(), 0, 0)).toBe(true);
  });
  it("sonraki kalıp, önceki çiçek dört beceriyle açınca açılır (yalnız bitirmek yetmez)", () => {
    expect(kalipAcikMi(paket, bitir(bosIlerleme(), 0, 0, 4), 0, 1)).toBe(false);
    const k = paket.seviyeler[0]!.kaliplar[0]!;
    const a = cicekAnahtari(0, k);
    expect(kalipAcikMi(paket, { ...bosIlerleme(), puan: { [a]: "2222.2222.2222.2200" } }, 0, 1)).toBe(true);
    expect(kalipAcikMi(paket, { ...bosIlerleme(), puan: { [a]: "2222.2222.2222.0000" } }, 0, 1)).toBe(false);
  });
  it("çalışılmış çiçek kilitlenmez (eski kuralla kazanılan ilerleme kalır)", () => {
    expect(kalipAcikMi(paket, bitir(bosIlerleme(), 0, 1, 1), 0, 1)).toBe(true);
  });
  it("sonraki seviye, öncekinin %70'i bitince açılır (10 cümle → 7)", () => {
    const il = bitir(bitir(bosIlerleme(), 0, 0, 4), 0, 1, 2);
    expect(seviyeAcikMi(paket, il, 1)).toBe(false);
    expect(seviyeAcikMi(paket, bitir(il, 0, 1, 3), 1)).toBe(true);
  });
  it("seviye testi seviyeleri açar", () => {
    expect(seviyeAcikMi(paket, { ...bosIlerleme(), placementLevel: 1 }, 1)).toBe(true);
  });
  it("seviye testi: seviyeye kadar her bölümün yalnız ilk çiçeği açılır", () => {
    const il = { ...bosIlerleme(), placementLevel: 1 };
    expect(kalipAcikMi(paket, il, 0, 1)).toBe(false);
    expect(kalipAcikMi(paket, il, 1, 0)).toBe(true);
    expect(kalipAcikMi(paket, il, 2, 1)).toBe(false);
    const ust = { ...bosIlerleme(), placementLevel: 2 };
    expect(kalipAcikMi(paket, ust, 2, 1)).toBe(true);
    expect(kalipAcikMi(paket, ust, 2, 2)).toBe(false);
  });
  it("ilk seviyede eski anahtar (yalnız tam cümle) da tamamlanmış sayılır", () => {
    expect(ogeBittiMi({ xp: 0, done: { "I w0": 1 } }, 0, paket.seviyeler[0]!.kaliplar[0]!, 0)).toBe(true);
    expect(ogeBittiMi({ xp: 0, done: { "We w0": 1 } }, 1, paket.seviyeler[1]!.kaliplar[0]!, 0)).toBe(false);
  });
});

describe("seri", () => {
  const gun = (s: string) => new Date(`${s}T12:00:00`);
  it("ilk gün 1", () => expect(seriGuncelle(undefined, gun("2026-01-02"))).toEqual({ n: 1, last: "2026-01-02" }));
  it("ardışık gün artar", () => expect(seriGuncelle({ n: 3, last: "2026-01-01" }, gun("2026-01-02")).n).toBe(4));
  it("aynı gün değişmez", () => expect(seriGuncelle({ n: 3, last: "2026-01-02" }, gun("2026-01-02")).n).toBe(3));
  it("gün atlanınca sıfırdan başlar", () =>
    expect(seriGuncelle({ n: 9, last: "2025-12-30" }, gun("2026-01-02")).n).toBe(1));
});

describe("birleştirme ve aşama", () => {
  it("tamamlananlar birleşir, XP en yükseği olur", () => {
    const s = ilerlemeBirlestir({ xp: 50, done: { a: 1 } }, { xp: 20, done: { b: 1 } });
    expect(s).toEqual({ xp: 50, done: { a: 1, b: 1 } });
  });
  it("XP'ye göre aşama", () => {
    expect(asama(0).ad).toBe("Tohum");
    expect(asama(299).ad).toBe("Filiz");
    expect(asama(1000).ad).toBe("Orman");
  });
});

describe("eskiIlerlemeyiTemizle", () => {
  const yeni = ilerlemeAnahtari(0, paket.seviyeler[0]!.kaliplar[0]!, paket.seviyeler[0]!.kaliplar[0]!.ogeler[0]!);
  it("geçerli anahtarlar varsa aynı nesneyi döndürür", () => {
    const il: Ilerleme = { xp: 5, done: { [yeni]: 1, "I w0": 1 } };
    expect(eskiIlerlemeyiTemizle(il, paket)).toBe(il);
  });
  it("eski anahtarları siler, XP'yi korur, açılmış seviyeyi açık tutar", () => {
    const done: Ilerleme["done"] = { [yeni]: 1 };
    for (let i = 0; i < 63; i++) done[`0|Simple Present|eski cümle ${i}`] = 1;
    const sonuc = eskiIlerlemeyiTemizle<Ilerleme>({ xp: 300, done, streak: { n: 2, last: "2026-12-01" } }, paket);
    expect(sonuc.done).toEqual({ [yeni]: 1 });
    expect(sonuc.xp).toBe(300);
    expect(sonuc.streak).toEqual({ n: 2, last: "2026-12-01" });
    expect(sonuc.placementLevel).toBe(1);
    expect(seviyeAcikMi(paket, sonuc, 1)).toBe(true);
  });
  it("az ilerlemede seviye açmaz, var olan seviye testini düşürmez", () => {
    expect(eskiIlerlemeyiTemizle<Ilerleme>({ xp: 0, done: { "0|X|eski": 1 } }, paket).placementLevel).toBeUndefined();
    expect(eskiIlerlemeyiTemizle({ xp: 0, done: { "0|X|eski": 1 }, placementLevel: 1 }, paket).placementLevel).toBe(1);
  });
});
