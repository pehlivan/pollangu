import { describe, expect, it } from "vitest";
import { ROZETLER } from "@/lib/rozet/rozet";
import {
  aksamGonderimleri,
  belirtecler,
  bugunBaslayanOzelGun,
  cronYetkili,
  gunEkle,
  hatirlatmaMesaji,
  iosMu,
  OZEL_GUN_ADLARI,
  ozelGunMesaji,
  sabahGonderimleri,
  suregelenSeri,
  type Abone,
} from "./bildirim";

const BUGUN = "2026-12-16";
const abone = (uid: string, ek: Partial<Abone> = {}): Abone => ({
  uid,
  belirtecler: [{ cihaz: "c1", t: "tok-" + uid }],
  durum: {},
  ...ek,
});

describe("belirtecler", () => {
  it("geçerli cihazları döndürür, bozukları atlar", () => {
    expect(belirtecler({ c: { a: { t: "x", z: 1 }, b: { t: "" }, c: null, d: { t: 5 } } })).toEqual([
      { cihaz: "a", t: "x" },
    ]);
    expect(belirtecler(undefined)).toEqual([]);
    expect(belirtecler({ c: "x" })).toEqual([]);
  });
});

describe("suregelenSeri", () => {
  it("dün çalıştıysa seri sürer, daha eskiyse bozulmuştur", () => {
    expect(suregelenSeri({ n: 5, last: "2026-12-15" }, BUGUN)).toBe(5);
    expect(suregelenSeri({ n: 5, last: "2026-12-14" }, BUGUN)).toBe(0);
    expect(suregelenSeri({ n: 5, last: BUGUN }, BUGUN)).toBe(5);
    expect(suregelenSeri(undefined, BUGUN)).toBe(0);
  });
  it("ay ve yıl sınırında da dünü doğru bulur", () => {
    expect(gunEkle("2027-01-01", -1)).toBe("2026-12-31");
    expect(gunEkle("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("hatirlatmaMesaji", () => {
  it("seri 2+ ise seri metni, {n} doldurulur", () => {
    const m = hatirlatmaMesaji(7, BUGUN);
    expect(`${m.baslik} ${m.govde}`).toContain("7");
    expect(`${m.baslik} ${m.govde}`).not.toContain("{");
  });
  it("seri 0/1 ise serisiz metin", () => {
    for (const n of [0, 1]) expect(`${hatirlatmaMesaji(n, BUGUN).baslik}`).not.toMatch(/\d/);
  });
  it("metin her gün sırayla değişir, üç günde bir döner", () => {
    const gunler = [0, 1, 2, 3].map((i) => hatirlatmaMesaji(4, gunEkle(BUGUN, i)).baslik);
    expect(new Set(gunler.slice(0, 3)).size).toBe(3);
    expect(gunler[3]).toBe(gunler[0]);
  });
});

describe("özel gün", () => {
  it("her özel gün rozetinin bildirimde bir adı var", () => {
    for (const r of ROZETLER.filter((r) => r.type === "ozelgun")) expect(OZEL_GUN_ADLARI[r.id], r.id).toBeTruthy();
  });
  it("tek günlük özel gün o gün bulunur", () => {
    expect(bugunBaslayanOzelGun("2027-10-29")?.id).toBe("cumhuriyet-cicegi");
    expect(bugunBaslayanOzelGun("2027-10-30")).toBeUndefined();
  });
  it("bayramda yalnız ilk gün", () => {
    expect(bugunBaslayanOzelGun("2027-03-09")?.id).toBe("bayram-sekeri");
    expect(bugunBaslayanOzelGun("2027-03-10")).toBeUndefined();
    expect(bugunBaslayanOzelGun("2027-05-16")?.id).toBe("bayram-bahcesi");
    // 19 Mayıs Kurban Bayramı'nın son günü; o gün başlayan Gençlik Bayramı gönderilir.
    expect(bugunBaslayanOzelGun("2027-05-19")?.id).toBe("genc-filiz");
  });
  it("yıl dönen pencere (31 Aralık–1 Ocak) yalnız 31 Aralık'ta", () => {
    expect(bugunBaslayanOzelGun("2026-12-31")?.id).toBe("yilbasi-cicegi");
    expect(bugunBaslayanOzelGun("2027-01-01")).toBeUndefined();
  });
  it("mesaj {gun} ve {rozet} ile dolar", () => {
    const r = bugunBaslayanOzelGun("2027-03-09")!;
    expect(ozelGunMesaji(r)).toEqual({
      baslik: "Bugün Ramazan Bayramı 🎉",
      govde: "Bugüne özel Bayram Şekeri rozeti seni bekliyor. Bir çiçek açman yeter!",
    });
  });
});

describe("aksamGonderimleri", () => {
  it("bugün çalışana, bugün hatırlatma alana ve cihazı olmayana göndermez", () => {
    const g = aksamGonderimleri(
      [
        abone("calisti", { streak: { n: 3, last: BUGUN } }),
        abone("aldi", { durum: { h: BUGUN } }),
        abone("cihazsiz", { belirtecler: [] }),
        abone("serili", { streak: { n: 4, last: "2026-12-15" } }),
        abone("yeni"),
        abone("sabahAldi", { durum: { o: BUGUN } }),
      ],
      BUGUN,
    );
    expect(g.map((x) => x.uid)).toEqual(["serili", "yeni", "sabahAldi"]);
    expect(g[0]!.mesaj.baslik + g[0]!.mesaj.govde).toContain("4");
  });
});

describe("sabahGonderimleri", () => {
  it("özel gün yoksa kimseye gitmez", () => {
    expect(sabahGonderimleri([abone("a")], BUGUN)).toEqual([]);
  });
  it("özel günde, bugün almamış her aboneye (çalışmış olsa da)", () => {
    const g = sabahGonderimleri(
      [abone("a", { streak: { n: 1, last: "2027-10-29" } }), abone("b", { durum: { o: "2027-10-29" } })],
      "2027-10-29",
    );
    expect(g.map((x) => x.uid)).toEqual(["a"]);
    expect(g[0]!.mesaj.baslik).toBe("Bugün Cumhuriyet Bayramı 🎉");
  });
});

describe("cronYetkili", () => {
  const sir = "0123456789abcdef0123";
  it("yalnız doğru Bearer sırrını kabul eder", () => {
    expect(cronYetkili(`Bearer ${sir}`, sir)).toBe(true);
    expect(cronYetkili(`Bearer ${sir}x`, sir)).toBe(false);
    expect(cronYetkili(null, sir)).toBe(false);
  });
  it("sır tanımsız ya da kısaysa hiçbir isteği kabul etmez", () => {
    expect(cronYetkili("Bearer undefined", undefined)).toBe(false);
    expect(cronYetkili("Bearer kisa", "kisa")).toBe(false);
  });
});

describe("iosMu", () => {
  it("iPhone ve iPad'i tanır (masaüstü kılığındaki iPad dahil)", () => {
    expect(iosMu("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(true);
    expect(iosMu("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe(true);
    expect(iosMu("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe(false);
    expect(iosMu("Mozilla/5.0 (Linux; Android 14)")).toBe(false);
  });
});
