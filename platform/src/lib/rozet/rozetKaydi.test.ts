import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { ilerlemeAnahtari } from "@/lib/icerik/yardimci";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { gunNo } from "@/lib/ogrenme/gunluk";
import {
  dersSonuRozetleri,
  haftalikRozetler,
  kutlamaBasligi,
  rozetKaydiBirlestir,
  rozetKaydiCoz,
  rozetVerisi,
  type RozetGirdisi,
} from "./rozetKaydi";
import { rozetVitrini } from "./vitrin";

const kalip = (ad: string) => ({
  grup: "G",
  kalip: ad,
  ogeler: Array.from({ length: 8 }, (_, i) => ({ kelime: `w${i}` })),
});
const paket = {
  dil: "tr-en",
  seviyeler: [{ ad: "Tohum", cef: "A1", kaliplar: [kalip("I am"), kalip("I can"), kalip("I will")] }],
} as unknown as PaketIskeleti;

/** 2026-12-16 çarşamba, öğlen (yerel). */
const simdi = new Date(2026, 11, 16, 12);
const bugun = gunNo(simdi);

/** Çiçeğin 8 yaprağını bugün sular ve dört beceriyi tam puanla açtırır. */
function cicekAc(g: RozetGirdisi, k: number, gun = bugun) {
  const p = paket.seviyeler[0]!.kaliplar[k]!;
  p.ogeler.forEach((o) => (g.done[ilerlemeAnahtari(0, p, o)] = gun));
  g.puan = { ...g.puan, [cicekAnahtari(0, p)]: "22222222.22222222.22222222.22222222" };
}

describe("rozet kaydı", () => {
  it("bozuk alanlar düşer, birleştirmede en erken tarih ve en çok yaprak kalır", () => {
    expect(rozetKaydiCoz({ k: { a: "2026-12-01", b: 3 }, y: { 1: "x" }, s: "5", w: 7 })).toMatchObject({
      k: { a: "2026-12-01" },
    });
    const a = { k: { "ilk-isik": "2026-12-10" }, y: { [bugun]: 8 }, s: bugun - 1, w: "2026-W50" };
    const b = {
      k: { "ilk-isik": "2026-12-05", "ilk-cicek": "2026-12-12" },
      y: { [bugun]: 16 },
      s: bugun,
      w: "2026-W51",
    };
    expect(rozetKaydiBirlestir(a, b)).toEqual({
      k: { "ilk-isik": "2026-12-05", "ilk-cicek": "2026-12-12" },
      y: { [bugun]: 16 },
      s: bugun,
      w: "2026-W51",
    });
  });

  it("söz (z) ve görev işareti (g): çözülür, birleştirmede yeni söz ve aynı günün işaretleri kalır", () => {
    expect(rozetKaydiCoz({ k: {}, z: { n: 14, b: bugun }, g: { d: bugun, a: 5 } })).toEqual({
      k: {},
      z: { n: 14, b: bugun },
      g: { d: bugun, a: 5 },
    });
    expect(rozetKaydiCoz({ k: {}, z: { n: 10, b: bugun }, g: { d: bugun, a: 99 } })).toEqual({ k: {} });
    const a = { k: {}, z: { n: 7 as const, b: bugun - 9 }, g: { d: bugun, a: 1 } };
    const b = { k: {}, z: { n: 30 as const, b: bugun - 1 }, g: { d: bugun, a: 4 } };
    expect(rozetKaydiBirlestir(a, b)).toMatchObject({ z: { n: 30, b: bugun - 1 }, g: { d: bugun, a: 5 } });
    expect(rozetKaydiBirlestir(a, { k: {}, g: { d: bugun - 1, a: 15 } })).toMatchObject({ g: { d: bugun, a: 1 } });
  });

  it("7 günlük söz her gün tutulunca son günün dersinde Yedi Günlük Söz kazanılır", () => {
    const g: RozetGirdisi = { xp: 50, done: {}, rozet: { k: {}, z: { n: 7, b: bugun - 6 } } };
    // 6 gün önceki günlerden yalnız rozet kaydının yaprak sayıları kalmış; bugün bir yaprak sulanıyor.
    g.rozet!.y = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [String(bugun - i), 3]));
    const p = paket.seviyeler[0]!.kaliplar[0]!;
    g.done[ilerlemeAnahtari(0, p, p.ogeler[0]!)] = bugun;
    expect(dersSonuRozetleri(g, paket, simdi).yeniler).toContain("soz-7");
    // Bir gün kaçtıysa rozet yok.
    delete g.rozet!.y![String(bugun - 3)];
    expect(dersSonuRozetleri(g, paket, simdi).yeniler).not.toContain("soz-7");
  });

  it("ilk ders: İlk Işık; ilk açılan çiçek: İlk Çiçek; aynı rozet ikinci kez verilmez", () => {
    const g: RozetGirdisi = { xp: 50, done: {} };
    const p = paket.seviyeler[0]!.kaliplar[0]!;
    g.done[ilerlemeAnahtari(0, p, p.ogeler[0]!)] = bugun;
    const r1 = dersSonuRozetleri(g, paket, simdi);
    expect(r1.yeniler).toEqual(["ilk-isik"]);
    expect(r1.kayit.k["ilk-isik"]).toBe("2026-12-16");
    cicekAc(g, 0);
    const r2 = dersSonuRozetleri({ ...g, rozet: r1.kayit }, paket, simdi);
    expect(r2.yeniler).toEqual(["ilk-cicek"]);
    expect(r2.kayit.k["en:ilk-cicek"]).toBe("2026-12-16");
    expect(r2.kayit.y?.[bugun]).toBe(8);
  });

  it("bir günde 3 çiçek: Günün Buketi; Aralık'ta ay rozetleri ilerler", () => {
    const g: RozetGirdisi = { xp: 0, done: {} };
    [0, 1, 2].forEach((k) => cicekAc(g, k));
    const r = dersSonuRozetleri(g, paket, simdi);
    expect(r.yeniler).toContain("gunun-buketi");
    const v = rozetVerisi({ ...g, rozet: r.kayit }, paket, simdi);
    expect(v).toMatchObject({
      todayFlowers: 3,
      flowersBloomed: 3,
      monthFlowers: 3,
      goalStreakDays: 1,
      monthActiveDays: 1,
    });
  });

  it("açılan çiçek rozetleri her dil için ayrı kazanılır, öbürleri ortak", () => {
    const g: RozetGirdisi = {
      xp: 0,
      done: {},
      lang: "ru",
      rozet: { k: { "en:ilk-cicek": "2026-12-01", "ilk-isik": "2026-12-01" } },
    };
    cicekAc(g, 0);
    const r = dersSonuRozetleri(g, paket, simdi);
    expect(r.yeniler).toEqual(["ilk-cicek"]);
    expect(Object.keys(r.kayit.k).sort()).toEqual(["en:ilk-cicek", "ilk-isik", "ru:ilk-cicek"]);
    const en = rozetVitrini(r.kayit, rozetVerisi(g, paket, simdi), "es").flatMap((x) => x.ogeler);
    expect(en.find((o) => o.rozet.id === "ilk-cicek")?.sayi).toBe(0);
    expect(en.find((o) => o.rozet.id === "ilk-isik")?.sayi).toBe(1);
  });

  it("7 gün ara verip dönen Yeniden Filizlen alır", () => {
    const g: RozetGirdisi = { xp: 10, done: {}, rozet: { k: { "ilk-isik": "2026-12-01" }, s: bugun - 8 } };
    const p = paket.seviyeler[0]!.kaliplar[0]!;
    g.done[ilerlemeAnahtari(0, p, p.ogeler[0]!)] = bugun;
    expect(dersSonuRozetleri(g, paket, simdi).yeniler).toEqual(["yeniden-filizlen"]);
  });

  it("seri yalnız dün ya da bugün sulandıysa sayılır", () => {
    const g = (last: string): RozetGirdisi => ({ xp: 0, done: {}, streak: { n: 5, last } });
    expect(rozetVerisi(g("2026-12-15"), paket, simdi).streakDays).toBe(5);
    expect(rozetVerisi(g("2026-12-13"), paket, simdi).streakDays).toBe(0);
  });

  it("haftalık denetim: ilk açılışta yalnız işaretler; 7 günün hepsi etkinse Tam Hafta geçen haftaya yazılır", () => {
    const pzt = new Date(2026, 11, 21, 9);
    const ilk = haftalikRozetler({ xp: 0, done: {} }, pzt);
    expect(ilk).toEqual({ kayit: { k: {}, w: "2026-W52" }, yeniler: [] });
    const y: Record<string, number> = {};
    for (let d = gunNo(new Date(2026, 11, 14)); d <= gunNo(new Date(2026, 11, 20)); d++) y[d] = 8;
    const r = haftalikRozetler({ xp: 0, done: {}, rozet: { k: {}, y, w: "2026-W51" } }, pzt);
    expect(r.yeniler).toEqual(["tam-hafta"]);
    expect(r.kayit.k["tam-hafta-2026-W51"]).toBe("2026-12-21");
    // Aynı hafta ikinci açılış bir şey yapmaz.
    expect(haftalikRozetler({ xp: 0, done: {}, rozet: r.kayit }, pzt).yeniler).toEqual([]);
  });

  it("lig rozetleri: final sıra ve oyuncu sayısı geçen haftadan, yükseliş önceki haftaya göre", () => {
    const pzt = new Date(2026, 11, 21, 9);
    const gecenPzt = gunNo(new Date(2026, 11, 14));
    const g = (): RozetGirdisi => ({ xp: 0, done: {}, rozet: { k: {}, w: "2026-W51" } });
    const lig = (sira: number | null, oyuncu: number, onceki?: number) => [
      { bas: gecenPzt, sira, oyuncu },
      { bas: gecenPzt - 7, sira: onceki ?? null, oyuncu },
    ];
    const birinci = haftalikRozetler(g(), pzt, lig(1, 5, 4));
    expect(birinci.yeniler.sort()).toEqual(["podyum-cicegi", "yukselen-filiz", "zirve-cicegi"]);
    expect(birinci.kayit.k["zirve-cicegi-2026-W51"]).toBe("2026-12-21");
    // 5 kişiden az ligde Zirve ve Podyum yok; yükseliş yine sayılır.
    expect(haftalikRozetler(g(), pzt, lig(1, 4, 6)).yeniler).toEqual(["yukselen-filiz"]);
    expect(haftalikRozetler(g(), pzt, lig(3, 8, 5)).yeniler).toEqual(["podyum-cicegi"]);
    // Listede değilse (gizli ya da XP'siz) lig rozeti yok.
    expect(haftalikRozetler(g(), pzt, lig(null, 8, 9)).yeniler).toEqual([]);
    expect(haftalikRozetler(g(), pzt, []).kayit.w).toBe("2026-W52");
  });

  it("sunucu hatasında (lig null) hafta işaretlenmez, sonraki açılışta yeniden denenir", () => {
    const kayit = { k: {}, w: "2026-W51" };
    const r = haftalikRozetler({ xp: 0, done: {}, rozet: kayit }, new Date(2026, 11, 21, 9), null);
    expect(r).toEqual({ kayit, yeniler: [] });
  });

  it("kutlama başlığı kademe adını verir", () => {
    expect(kutlamaBasligi("seviye-tohum@2")).toBe("Büyüyor");
    expect(kutlamaBasligi("ilk-cicek")).toBe("İlk Çiçek");
  });
});

describe("rozet vitrini", () => {
  const v = rozetVerisi({ xp: 1200, done: {} }, paket, simdi);

  it("lig rozetleri, doğum günü ve yeni özel günler görünür; genel rozetler önce", () => {
    const gruplar = rozetVitrini(undefined, v, "en");
    const idler = gruplar.flatMap((g) => g.ogeler.map((o) => o.rozet.id));
    expect(idler).toEqual(expect.arrayContaining(["zirve-cicegi", "podyum-cicegi", "yukselen-filiz"]));
    const zirve = gruplar.flatMap((g) => g.ogeler).find((o) => o.rozet.id === "zirve-cicegi");
    expect(zirve?.ilerleme).toBeUndefined();
    expect(idler).toEqual(expect.arrayContaining(["pollangu-pastasi", "dayanisma-cicegi", "zafer-defnesi"]));
    expect(idler).toContain("aralik-kardeleni");
    expect(gruplar[0]!.ad).toBe("İlk gün");
    expect(gruplar.at(-1)!.ad).toBe("Özel günler");
  });

  it("aralık dışında ay rozetleri gizli (kazanılmadıysa)", () => {
    const ocak = rozetVerisi({ xp: 0, done: {} }, paket, new Date(2027, 0, 5, 12));
    const idler = rozetVitrini(undefined, ocak, "en").flatMap((g) => g.ogeler.map((o) => o.rozet.id));
    expect(idler).not.toContain("aralik-kardeleni");
    const kazanmis = rozetVitrini({ k: { "aralik-kardeleni-2026": "2026-12-28" } }, ocak, "en").flatMap(
      (g) => g.ogeler,
    );
    expect(kazanmis.find((o) => o.rozet.id === "aralik-kardeleni")?.tarih).toBe("2026-12-28");
  });

  it("kademe, tekrar sayısı ve ilerleme", () => {
    const kayit = {
      k: {
        "en:seviye-tohum@1": "2026-12-01",
        "ru:seviye-tohum@3": "2026-12-02",
        "tam-hafta-2026-W49": "2026-12-07",
        "tam-hafta-2026-W50": "2026-12-14",
        "gunesli-sabah": "2026-12-10",
      },
    };
    const ogeler = rozetVitrini(kayit, { ...v, levelFlowers: { tohum: 14 } }, "en").flatMap((g) => g.ogeler);
    const bul = (id: string) => ogeler.find((o) => o.rozet.id === id)!;
    expect(bul("seviye-tohum")).toMatchObject({
      kademe: 1,
      gorsel: "seviye-tohum@1",
      baslik: "Ekildi",
      ilerleme: { simdi: 14, hedef: 30 },
    });
    expect(bul("seviye-filiz")).toMatchObject({
      kademe: 0,
      gorsel: "seviye-filiz@1",
      ilerleme: { simdi: 0, hedef: 10 },
    });
    expect(bul("tam-hafta")).toMatchObject({ sayi: 2, tarih: "2026-12-14" });
    expect(bul("gunesli-sabah").ilerleme).toBeUndefined();
    expect(bul("ogle-gunesi").ilerleme).toEqual({ simdi: 1200, hedef: 5000 });
  });
});
