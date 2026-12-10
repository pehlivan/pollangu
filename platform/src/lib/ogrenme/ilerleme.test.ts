import { describe, expect, it } from "vitest";
import type { DersPaketi } from "@/lib/icerik/sema";
import { ilerlemeAnahtari } from "@/lib/icerik/yardimci";
import {
  asama,
  bosIlerleme,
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
  it("sonraki kalıp, öncekinin yarısı bitince açılır", () => {
    expect(kalipAcikMi(paket, bitir(bosIlerleme(), 0, 0, 1), 0, 1)).toBe(false);
    expect(kalipAcikMi(paket, bitir(bosIlerleme(), 0, 0, 2), 0, 1)).toBe(true);
  });
  it("sonraki seviye, öncekinin %70'i bitince açılır (10 cümle → 7)", () => {
    const il = bitir(bitir(bosIlerleme(), 0, 0, 4), 0, 1, 2);
    expect(seviyeAcikMi(paket, il, 1)).toBe(false);
    expect(seviyeAcikMi(paket, bitir(il, 0, 1, 3), 1)).toBe(true);
  });
  it("seviye testi seviyeleri açar", () => {
    expect(seviyeAcikMi(paket, { ...bosIlerleme(), placementLevel: 1 }, 1)).toBe(true);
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
