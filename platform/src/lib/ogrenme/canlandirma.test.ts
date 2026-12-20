import { describe, expect, it } from "vitest";
import {
  CANLANDIRMA_BEDELI,
  canlandir,
  canlandirmaDurumu,
  gunesBakiyesi,
  harcamaBirlestir,
  harcamaCoz,
} from "./canlandirma";
import { seriGuncelle, suregelenSeri } from "./ilerleme";

const BUGUN = "2026-12-20";
const NO = 20807; // 2026-12-20
// Dondurma 3 gün önce kullanıldı: dünü kapatamaz.
const kirilacak = { n: 9, last: "2026-12-18", d: "2026-12-17" };

describe("Harcanabilir güneş", () => {
  it("bakiye = toplam XP − harcanan, en az 0", () => {
    expect(gunesBakiyesi(320, undefined)).toBe(320);
    expect(gunesBakiyesi(320, { s: 50 })).toBe(270);
    expect(gunesBakiyesi(30, { s: 50 })).toBe(0);
  });

  it("sayaç çözülür ve birleşir: harcanan büyük olan, son canlandırma büyük olan", () => {
    expect(harcamaCoz({ s: 50, c: NO })).toEqual({ s: 50, c: NO });
    expect(harcamaCoz({ s: 50, c: 5 })).toEqual({ s: 50 });
    expect(harcamaCoz({ s: -1 })).toBeUndefined();
    expect(harcamaCoz({ s: 1.5 })).toBeUndefined();
    expect(harcamaCoz("x")).toBeUndefined();
    expect(harcamaBirlestir({ s: 50, c: NO - 9 }, { s: 100, c: NO - 2 })).toEqual({ s: 100, c: NO - 2 });
    expect(harcamaBirlestir(undefined, { s: 50 })).toEqual({ s: 50 });
  });
});

describe("Nazik canlandırma", () => {
  it("yalnız dün kaçırılıp dondurma dünü kapatamıyorsa kart çıkar", () => {
    const d = canlandirmaDurumu(kirilacak, 200, undefined, BUGUN, NO)!;
    expect(d).toMatchObject({
      seri: 9,
      gun: "2026-12-19",
      bedel: CANLANDIRMA_BEDELI,
      bakiye: 200,
      yeterli: true,
      hakVar: true,
    });
    // Dondurma hazırsa kendiliğinden kapanır: kart yok.
    expect(canlandirmaDurumu({ n: 9, last: "2026-12-18" }, 200, undefined, BUGUN, NO)).toBeNull();
    // Dün çalışıldıysa, bugün çalışıldıysa, iki gün kaçırıldıysa ya da seri yoksa kart yok.
    expect(canlandirmaDurumu({ ...kirilacak, last: "2026-12-19" }, 200, undefined, BUGUN, NO)).toBeNull();
    expect(canlandirmaDurumu({ ...kirilacak, last: BUGUN }, 200, undefined, BUGUN, NO)).toBeNull();
    expect(canlandirmaDurumu({ ...kirilacak, last: "2026-12-17" }, 200, undefined, BUGUN, NO)).toBeNull();
    expect(canlandirmaDurumu({ ...kirilacak, n: 0 }, 200, undefined, BUGUN, NO)).toBeNull();
    expect(canlandirmaDurumu(undefined, 200, undefined, BUGUN, NO)).toBeNull();
  });

  it("bakiye yetmezse ya da bu hafta kullanıldıysa düğme kapalı", () => {
    expect(canlandirmaDurumu(kirilacak, 80, { s: 40 }, BUGUN, NO)).toMatchObject({ bakiye: 40, yeterli: false });
    const hafta = canlandirmaDurumu(kirilacak, 500, { s: 50, c: NO - 3 }, BUGUN, NO)!;
    expect(hafta).toMatchObject({ hakVar: false, hakaKalan: 4 });
    expect(canlandirmaDurumu(kirilacak, 500, { s: 50, c: NO - 7 }, BUGUN, NO)!.hakVar).toBe(true);
    expect(canlandir(kirilacak, 80, { s: 40 }, BUGUN, NO)).toBeNull();
    expect(canlandir(kirilacak, 500, { s: 50, c: NO - 3 }, BUGUN, NO)).toBeNull();
  });

  it("canlandırınca dün kapanır, seri sürer (sayı artmaz), dondurma günü aynı kalır, 50 güneş harcanır", () => {
    const r = canlandir(kirilacak, 200, { s: 10 }, BUGUN, NO)!;
    expect(r.streak).toEqual({ n: 9, last: "2026-12-19", d: "2026-12-17" });
    expect(r.h).toEqual({ s: 60, c: NO });
    expect(gunesBakiyesi(200, r.h)).toBe(140);
    // Önce kırılıyordu; şimdi süren seri 9, bugün sulayınca 10.
    expect(suregelenSeri(kirilacak, BUGUN)).toBe(0);
    expect(suregelenSeri(r.streak, BUGUN)).toBe(9);
    expect(seriGuncelle(r.streak, new Date(2026, 11, 20, 12))).toEqual({ n: 10, last: BUGUN, d: "2026-12-17" });
    // Aynı gün ikinci kez canlandırılamaz.
    expect(canlandirmaDurumu(r.streak, 200, r.h, BUGUN, NO)).toBeNull();
  });
});

describe("Rozet kaydında harcanan güneş", () => {
  it("`h` çözülür ve iki cihaz arasında birleşir", async () => {
    const { rozetKaydiBirlestir, rozetKaydiCoz } = await import("@/lib/rozet/rozetKaydi");
    const a = rozetKaydiCoz({ k: {}, h: { s: 50, c: NO } });
    expect(a.h).toEqual({ s: 50, c: NO });
    expect(rozetKaydiCoz({ k: {}, h: { s: "x" } }).h).toBeUndefined();
    expect(rozetKaydiBirlestir(a, { k: {}, h: { s: 100, c: NO - 8 } })!.h).toEqual({ s: 100, c: NO });
  });
});
