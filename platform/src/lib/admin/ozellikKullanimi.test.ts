import { describe, expect, it } from "vitest";
import { haftaKullanimi, ozellikKullanimi, type KullaniciKaydi } from "./ozellikKullanimi";

const B = 20_000; // bugün
const gunStr = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10);
const istatGunu = (d: number, dogru = 1) => ({
  [d]: { b: { "0w": [dogru, 0, 0, 0, 0, 0] as [number, number, number, number, number, number] } },
});

describe("özellik kullanımı", () => {
  it("boş kayıtta her şey sıfır", () => {
    const o = ozellikKullanimi([{}], B);
    expect(o.bu.aktif).toBe(0);
    expect(o.buPencere).toEqual({ bas: B - 6, bit: B });
    expect(o.oncekiPencere).toEqual({ bas: B - 13, bit: B - 7 });
  });

  it("aktif: pencere içinde doğru ya da gösterilen cevap; yalnız yanlış sayılmaz", () => {
    const k: KullaniciKaydi[] = [
      { istat: istatGunu(B - 2) },
      { istat: { [B - 1]: { b: { "0r": [0, 3, 1, 0, 0, 0] } } } },
      { istat: { [B - 1]: { b: { "0r": [0, 3, 0, 0, 0, 0] } } } },
      { istat: istatGunu(B - 9) },
    ];
    const o = ozellikKullanimi(k, B);
    expect(o.bu.aktif).toBe(2);
    expect(o.onceki.aktif).toBe(1);
  });

  it("görev: son toplama günü pencerede; bonus biti görev sayılmaz", () => {
    const k: KullaniciKaydi[] = [
      { rozet: { g: { d: B, a: 15 } } },
      { rozet: { g: { d: B - 3, a: 2 } } },
      { rozet: { g: { d: B, a: 0 } } },
    ];
    expect(ozellikKullanimi(k, B).bu.gorev).toEqual({ kullanici: 2, gorev: 4, hepsi: 1 });
  });

  it("söz: veren başlangıç gününe göre; tamamlanan yalnız bitmiş ve tutulmuş söz", () => {
    const tutulan: KullaniciKaydi = {
      rozet: { z: { n: 7, b: B - 8 } },
      istat: Object.assign({}, ...Array.from({ length: 7 }, (_, i) => istatGunu(B - 8 + i))),
    };
    const yarim: KullaniciKaydi = { rozet: { z: { n: 7, b: B - 8 } }, istat: istatGunu(B - 8) };
    const suren: KullaniciKaydi = { rozet: { z: { n: 14, b: B - 2 } } };
    const o = ozellikKullanimi([tutulan, yarim, suren], B);
    expect(o.bu.soz).toEqual({ veren: 1, tamamlanan: { "7": 1, "14": 0, "30": 0 } });
    expect(o.onceki.soz.veren).toBe(2);
  });

  it("canlandırma, anı mührü ve Petek Defteri pencereye göre", () => {
    const k: KullaniciKaydi[] = [
      {
        rozet: {
          h: { s: 100, c: B - 1 },
          a: {
            "r:x": `${gunStr(B)}|en|I am here`,
            "c:en:y": `${gunStr(B - 10)}|en|Hi`,
            "r:z": `${gunStr(B - 5)}|es|Hola`,
          },
        },
        sinav: { z: { a: { g: B }, b: { g: B - 1 }, c: { g: B - 20 } } },
      },
      { rozet: { h: { s: 50, c: B - 8 } } },
    ];
    const o = ozellikKullanimi(k, B);
    expect(o.bu.canlandirma).toEqual({ kullanim: 1, gunes: 50 });
    expect(o.onceki.canlandirma).toEqual({ kullanim: 1, gunes: 50 });
    expect(o.bu.ani).toEqual({ kullanici: 1, ani: 2 });
    expect(o.onceki.ani).toEqual({ kullanici: 1, ani: 1 });
    expect(o.bu.petek).toEqual({ kullanici: 1, girdi: 2 });
  });

  it("bozuk değerler sayılmaz", () => {
    const h = haftaKullanimi([{ rozet: { a: { x: "bozuk" } }, sinav: { z: { a: {} } } }], { bas: B - 6, bit: B }, B);
    expect(h.ani.ani).toBe(0);
    expect(h.petek.girdi).toBe(0);
  });
});
