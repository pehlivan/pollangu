import { describe, expect, it } from "vitest";
import { avatarBul, avatarGecerliMi, avatarOner, AVATARLAR } from "./avatarlar";
import {
  gorunenAd,
  guncelSeri,
  haftaBasi,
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
    expect(guncelSeri({ n: 5, last: "2026-12-09" }, gun("2026-12-11"))).toBe(0);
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

  it("birinci", () => {
    const y = kendiniYerlestir(v.hafta, { uid: "u14", ad: "U14", avatar: "pollangu", deger: 200 }, 150);
    expect(y.sira).toBe(1);
    expect(y.ustSirayaFark).toBeNull();
  });
});
