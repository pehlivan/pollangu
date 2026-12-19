import { describe, expect, it } from "vitest";
import flowerlar from "../../../icerik/yds/flowers.json";
import sorular from "../../../icerik/yds/soru-turu.json";
import { bulutBelgesi, kayitCoz, kayitOku } from "@/lib/uygulama/kayit";
import {
  bugunBittiMi,
  cevapOku,
  cevapYaz,
  enZayifTurler,
  flowerTamamMi,
  sinavBirlestir,
  sinavCoz,
  siradaki,
  soruTuruSonucu,
  tahminiPuan,
  turCicegi,
  turOranlari,
  ydsAdimDurumu,
  ydsFlowerBittiMi,
  type SinavIlerlemesi,
} from "./ilerleme";
import { ydsDogrula } from "./yds";

const v = ydsDogrula(flowerlar, sorular);
const gun = "2026-12-18";
/** Flower'ın 3 sorusunu `dogrular` kadar doğru cevaplar. */
const turCevapla = (s: SinavIlerlemesi, no: number, dogrular: number) =>
  v.sorular
    .filter((q) => q.flower === no)
    .reduce((x, q, i) => {
      const yanlis = (["A", "B", "C", "D", "E"] as const).find((h) => h !== q.dogru)!;
      return i < dogrular ? cevapYaz(x, q.id, q.dogru, true, gun) : cevapYaz(x, q.id, yanlis, false, gun);
    }, s);

describe("sınav ilerlemesi", () => {
  it("cevap yazılır, son cevap geçerli; bozuk kayıtlar süzülür", () => {
    let s = cevapYaz({}, 7, "B", false, gun);
    s = cevapYaz(s, 7, "C", true, gun);
    expect(cevapOku(s, 7)).toEqual({ sik: "C", dogru: true });
    expect(s.t).toBe(gun);
    expect(sinavCoz({ c: { "1": "Z1", "2": "A0" }, b: { "1": "x", "2": 5 }, t: "dün", xp: 50 })).toEqual({
      c: { "2": "A0" },
      b: { "2": 5 },
    });
  });

  it("sıradaki adım: önce Flower, sonra Soru Turu, sonra bir sonraki Flower", () => {
    expect(siradaki({}, v)).toEqual({ flower: 1, adim: "flower" });
    let s: SinavIlerlemesi = { b: { "1": 1 } };
    expect(siradaki(s, v)).toEqual({ flower: 1, adim: "tur" });
    s = turCevapla(s, 1, 2);
    expect(soruTuruSonucu(s, v, 1)).toEqual({ toplam: 3, cevaplanan: 3, dogru: 2 });
    expect(flowerTamamMi(s, v, 1)).toBe(true);
    expect(siradaki(s, v)).toEqual({ flower: 2, adim: "flower" });
  });

  it("günün işi: bugün turu biten Flower'ın Soru Turu da bitince tamam", () => {
    let s: SinavIlerlemesi = { b: { "1": 500 } };
    expect(bugunBittiMi(s, v, 500)).toBe(false);
    s = turCevapla(s, 1, 0);
    expect(bugunBittiMi(s, v, 500)).toBe(true);
    expect(bugunBittiMi(s, v, 501)).toBe(false);
  });

  it("soru türü oranları, çiçek durumu ve en zayıf türler", () => {
    let s: SinavIlerlemesi = {};
    s = turCevapla(s, 1, 3); // Kelime
    s = turCevapla(s, 19, 1); // Dilbilgisi
    const o = turOranlari(s, v);
    expect(o.find((x) => x.tur.startsWith("Kelime"))).toMatchObject({ dogru: 3, cevaplanan: 3, oran: 1 });
    expect(o.find((x) => x.tur.startsWith("Dilbilgisi"))).toMatchObject({ dogru: 1, cevaplanan: 3 });
    expect(o.find((x) => x.tur.startsWith("Diyalog"))!.oran).toBeNull();
    expect([turCicegi(0.65), turCicegi(0.5), turCicegi(0.49), turCicegi(null)]).toEqual([
      "acik",
      "yari",
      "kapali",
      "kapali",
    ]);
    expect(enZayifTurler(o).map((x) => x.tur)).toEqual(["Dilbilgisi (7-16)", "Kelime (1-6)"]);
  });

  it("tahmini puan yalnız 30 cevaptan sonra, aralık olarak", () => {
    let s: SinavIlerlemesi = {};
    for (let no = 1; no <= 9; no++) s = turCevapla(s, no, 2);
    expect(tahminiPuan(s)).toBeNull(); // 27 cevap
    s = turCevapla(s, 10, 2);
    expect(tahminiPuan(s)).toEqual({ alt: 62, ust: 72, cevap: 30 });
  });

  it("cihaz ve hesap birleşir: turlar ve cevaplar korunur, bu cihazın cevabı geçer", () => {
    const yerel: SinavIlerlemesi = { b: { "1": 5 }, c: { "1": "A1" }, t: "2026-12-18" };
    const bulut: SinavIlerlemesi = { b: { "2": 4 }, c: { "1": "B0", "4": "C1" }, t: "2026-12-10" };
    expect(sinavBirlestir(yerel, bulut)).toEqual({
      b: { "1": 5, "2": 4 },
      c: { "1": "A1", "4": "C1" },
      t: "2026-12-18",
    });
    expect(sinavBirlestir(yerel, null)).toBe(yerel);
  });

  it("kayıtta ayrı alan: okunur, ana bulut belgesine ve dil ilerlemesine karışmaz", () => {
    const k = kayitOku(JSON.stringify({ xp: 10, done: {}, sinav: { yds: { b: { "1": 3 }, c: { "1": "E1" } } } }));
    expect(k.sinav?.yds).toEqual({ b: { "1": 3 }, c: { "1": "E1" } });
    expect(k.done).toEqual({});
    expect(bulutBelgesi(k)).not.toHaveProperty("sinav");
    expect(kayitCoz({ xp: 0, done: {}, sinav: { yds: "bozuk" } })).not.toHaveProperty("sinav");
  });

  it("YDS Flower'ı: Öğren, Oku ve Yaz adımlarının hepsi 8 yaprakta geçince biter", () => {
    const a = "0|G|K";
    expect(ydsAdimDurumu(undefined, a, 8)).toEqual({ ogren: false, reading: false, writing: false });
    expect(ydsAdimDurumu({ [a]: "22222222.12221222.22222220." }, a, 8)).toEqual({
      ogren: true,
      reading: true,
      writing: false,
    });
    expect(ydsFlowerBittiMi({ [a]: "22222222.12221222.22222220." }, a, 8)).toBe(false);
    expect(ydsFlowerBittiMi({ [a]: "22222222.12221222.21222222." }, a, 8)).toBe(true);
  });
});
