import { describe, expect, it } from "vitest";
import { avatarBul, avatarGecerliMi, avatarOner, AVATARLAR } from "./avatarlar";
import {
  gecmisHaftaBaslari,
  gorunenAd,
  guncelSeri,
  haftaBasi,
  haftaSirasi,
  haftaTablosu,
  haftaXp,
  haftalikXp,
  kendiniYerlestir,
  ligAyarCoz,
  siralamaKur,
  yenilenmeyeKalan,
  type LigGirdisi,
} from "./lig";

const gun = (t: string) => Math.round(Date.parse(t + "T00:00:00Z") / 864e5);

describe("hafta", () => {
  it("pazartesi başlar", () => {
    expect(haftaBasi(gun("2026-12-11"))).toBe(gun("2026-12-07")); // Cuma → Pazartesi
    expect(haftaBasi(gun("2026-12-07"))).toBe(gun("2026-12-07"));
    expect(haftaBasi(gun("2026-12-13"))).toBe(gun("2026-12-07")); // Pazar
    expect(yenilenmeyeKalan(gun("2026-12-13"))).toBe(1);
    expect(yenilenmeyeKalan(gun("2026-12-07"))).toBe(7);
  });
  it("haftalık XP yalnız bu haftayı toplar", () => {
    const istat = { [gun("2026-12-06")]: { x: 100 }, [gun("2026-12-07")]: { x: 20 }, [gun("2026-12-11")]: { x: 15 } };
    expect(haftalikXp(istat, gun("2026-12-11"))).toBe(35);
    expect(haftalikXp(undefined, gun("2026-12-11"))).toBe(0);
  });
});

describe("seri", () => {
  it("bugün ya da dün sulandıysa geçerli", () => {
    expect(guncelSeri({ n: 5, last: "2026-12-11" }, gun("2026-12-11"))).toBe(5);
    expect(guncelSeri({ n: 5, last: "2026-12-10" }, gun("2026-12-11"))).toBe(5);
    // Yalnız dün kaçırıldıysa seri dondurma korur; son dondurma 7 günden yeniyse korumaz.
    expect(guncelSeri({ n: 5, last: "2026-12-09" }, gun("2026-12-11"))).toBe(5);
    expect(guncelSeri({ n: 5, last: "2026-12-09", d: "2026-12-05" }, gun("2026-12-11"))).toBe(0);
    expect(guncelSeri({ n: 5, last: "2026-12-08" }, gun("2026-12-11"))).toBe(0);
    expect(guncelSeri({ n: 5, last: "2026-12-12" }, gun("2026-12-11"))).toBe(0);
    expect(guncelSeri(undefined, gun("2026-12-11"))).toBe(0);
  });
});

describe("ad ve ayar", () => {
  it("e-posta ve soyad görünmez", () => {
    expect(gorunenAd("Ayşe Nur Yılmaz", "abc")).toBe("Ayşe Y.");
    expect(gorunenAd("mustafa", "abc")).toBe("mustafa");
    expect(gorunenAd("a@b.com", "abcdef")).toBe("Çiçekçi ABCD");
    expect(gorunenAd(null, "xyz1")).toBe("Çiçekçi XYZ1");
  });
  it("ayar süzülür", () => {
    expect(ligAyarCoz({ a: "doktor", g: true, x: 1 })).toEqual({ a: "doktor", g: true });
    expect(ligAyarCoz({ a: "yok", g: "evet" })).toEqual({});
    expect(ligAyarCoz({ g: false })).toEqual({ g: false });
  });
  it("avatarlar", () => {
    expect(new Set(AVATARLAR.map((a) => a.id)).size).toBe(AVATARLAR.length);
    expect(avatarGecerliMi("asci")).toBe(true);
    expect(avatarBul("yok").id).toBe("pollangu");
    expect(avatarOner({ j: "Diş hekimi" })).toBe("doktor");
    expect(avatarOner({ a: "8" })).toBe("tomurcuk");
    expect(avatarOner({ a: "70", j: "emekli" })).toBe("bilge");
    expect(avatarOner(null)).toBe("pollangu");
  });
});

const g = (uid: string, hafta: number, ayar = {}): LigGirdisi => ({
  uid,
  ad: uid.toUpperCase(),
  ayar,
  deger: { hafta, seri: hafta % 7, cicek: Math.floor(hafta / 10) },
});

describe("sıralama", () => {
  const girdiler = Array.from({ length: 15 }, (_, i) => g(`u${i}`, (i + 1) * 10));
  girdiler.push(g("gizli", 9999, { g: true }), g("sifir", 0));
  const v = siralamaKur(girdiler, 0, 0);

  it("gizli ve sıfırlar listede yok, ilk 10", () => {
    expect(v.hafta.ilk).toHaveLength(10);
    expect(v.hafta.ilk[0]!.uid).toBe("u14");
    expect(v.hafta.degerler).toHaveLength(15);
    expect(v.hafta.ilk.some((s) => s.uid === "gizli")).toBe(false);
    expect(v.hafta.ilk[0]!.avatar).toBe("pollangu");
  });

  it("kendini güncel değerle yerleştirir", () => {
    // u2 sunucuda 30 XP; yerelde 125 oldu → 3. sıra (150, 140, 130 önde) değil: 150,140,130 > 125 → 4.
    const y = kendiniYerlestir(v.hafta, { uid: "u2", ad: "U2", avatar: "asci", deger: 125 }, 30);
    expect(y.sira).toBe(4);
    expect(y.toplam).toBe(15);
    expect(y.ilk[3]).toMatchObject({ uid: "u2", ben: true });
    expect(y.ustSirayaFark).toBe(6);
    expect(y.zirveyeFark).toBeNull();
  });

  it("misafir ilk 10 dışında: zirveye fark", () => {
    const y = kendiniYerlestir(v.hafta, { uid: "misafir", ad: "Sen", avatar: "pollangu", deger: 20 });
    expect(y.sira).toBe(14);
    expect(y.toplam).toBe(16);
    expect(y.ilk.some((s) => s.ben)).toBe(false);
    expect(y.zirveyeFark).toBe(41); // 10. kişi 60 XP
  });

  it("değeri 0 ise sırası yok", () => {
    const y = kendiniYerlestir(v.hafta, { uid: "yeni", ad: "Y", avatar: "pollangu", deger: 0 });
    expect(y.sira).toBeNull();
    expect(y.ilk).toHaveLength(10);
  });

  it("eşit değerde kart ve liste aynı sırayı gösterir; kullanıcı eşitlerin önünde", () => {
    const tablo = {
      ilk: [
        { uid: "a", ad: "A", avatar: "asci", deger: 9 },
        { uid: "b", ad: "B", avatar: "asci", deger: 5 },
        { uid: "c", ad: "C", avatar: "asci", deger: 5 },
        { uid: "d", ad: "D", avatar: "asci", deger: 2 },
      ],
      degerler: [9, 5, 5, 2],
    };
    const y = kendiniYerlestir(tablo, { uid: "ben", ad: "Ben", avatar: "asci", deger: 5 });
    expect(y.sira).toBe(2);
    expect(y.toplam).toBe(5);
    expect(y.ilk.map((s) => [s.uid, s.no])).toEqual([
      ["a", 1],
      ["ben", 2],
      ["b", 2],
      ["c", 2],
      ["d", 5],
    ]);
    expect(y.ilk.find((s) => s.ben)!.no).toBe(y.sira);
  });

  it("birinci", () => {
    const y = kendiniYerlestir(v.hafta, { uid: "u14", ad: "U14", avatar: "pollangu", deger: 200 }, 150);
    expect(y.sira).toBe(1);
    expect(y.ustSirayaFark).toBeNull();
  });
});

describe("geçmiş haftalar", () => {
  const pzt = gun("2026-12-07");
  const istat = (x: number, d = pzt) => ({ [d]: { x }, [d + 6]: { x: 1 } });
  const girdiler = [
    { uid: "a", istat: istat(99) },
    { uid: "b", istat: istat(49) },
    { uid: "c", istat: istat(49) },
    { uid: "d", istat: istat(9) },
    { uid: "gizli", gizli: true, istat: istat(500) },
    { uid: "gecen", istat: istat(300, pzt - 7) },
    { uid: "yok", istat: undefined },
  ];

  it("haftanın XP'si pazartesiden pazara 7 gün", () => {
    expect(haftaXp({ [pzt - 1]: { x: 5 }, [pzt]: { x: 2 }, [pzt + 6]: { x: 3 }, [pzt + 7]: { x: 9 } }, pzt)).toBe(5);
  });

  it("final sıra: eşit XP aynı sıra; gizliler ve XP'siz olanlar listede değil, oyuncu sayılmaz", () => {
    const t = haftaTablosu(girdiler, pzt);
    expect(haftaSirasi(t, "a")).toMatchObject({ bas: pzt, sira: 1, oyuncu: 4 });
    expect(haftaSirasi(t, "b")).toMatchObject({ bas: pzt, sira: 2, oyuncu: 4 });
    expect(haftaSirasi(t, "c").sira).toBe(2);
    expect(haftaSirasi(t, "d").sira).toBe(4);
    expect(haftaSirasi(t, "gizli").sira).toBeNull();
    expect(haftaSirasi(t, "gecen").sira).toBeNull();
    expect(haftaSirasi(haftaTablosu(girdiler, pzt - 7), "gecen")).toMatchObject({ bas: pzt - 7, sira: 1, oyuncu: 1 });
  });

  it("bu haftadan önceki 6 haftanın pazartesileri", () => {
    expect(gecmisHaftaBaslari(gun("2026-12-16"))).toEqual([0, 1, 2, 3, 4, 5].map((i) => gun("2026-12-07") - 7 * i));
  });
});

describe("Gölge lig (geçen haftaki sen)", () => {
  it("bu hafta pazartesiden bugüne; geçen hafta aynı güne kadar ve tamamı", async () => {
    const { golgeHafta, haftaBasi } = await import("./lig");
    const bugun = 20807; // 2026-12-20 pazar
    const bas = haftaBasi(bugun);
    const istat = {
      [bas]: { x: 30 },
      [bugun]: { x: 20 },
      [bas - 7]: { x: 40 },
      [bas - 4]: { x: 25 },
      [bas - 1]: { x: 100 },
      [bas - 8]: { x: 999 },
    } as unknown as Parameters<typeof golgeHafta>[0];
    // Pazar: geçen hafta aynı gün = geçen pazar, yani bütün hafta.
    expect(golgeHafta(istat, bugun)).toEqual({ bu: 50, gecen: 165, gecenTam: 165 });
    // Çarşamba (bas + 2): geçen hafta pazartesi–çarşamba.
    expect(golgeHafta(istat, bas + 2)).toEqual({ bu: 30, gecen: 40, gecenTam: 165 });
    expect(golgeHafta(undefined, bugun)).toEqual({ bu: 0, gecen: 0, gecenTam: 0 });
  });
});
