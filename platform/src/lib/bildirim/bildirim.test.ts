import { describe, expect, it } from "vitest";
import { ROZETLER } from "@/lib/rozet/rozet";
import type { Istat } from "@/lib/uygulama/istat";
import {
  aksamGonderimleri,
  gonderimOrtamiUygunMu,
  belirtecler,
  bugunBaslayanOzelGun,
  cronYetkili,
  duyuruGonderimleri,
  gunEkle,
  haftalikAday,
  haftalikMesaj,
  hatirlatmaMesaji,
  iosMu,
  OZEL_GUN_ADLARI,
  ozelGunMesaji,
  sabahGonderimleri,
  suregelenSeri,
  type Abone,
  oneriGosterilsinMi,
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
  it("dün çalıştıysa seri sürer, daha eskiyse bozulmuştur (dondurma tek günü kapatır)", () => {
    expect(suregelenSeri({ n: 5, last: "2026-12-15" }, BUGUN)).toBe(5);
    expect(suregelenSeri({ n: 5, last: "2026-12-14" }, BUGUN)).toBe(5);
    expect(suregelenSeri({ n: 5, last: "2026-12-14", d: "2026-12-12" }, BUGUN)).toBe(0);
    expect(suregelenSeri({ n: 5, last: "2026-12-13" }, BUGUN)).toBe(0);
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
        abone("geriCagrildi", { durum: { g: BUGUN } }),
        abone("dunGeriCagrildi", { durum: { g: "2026-12-01" } }),
      ],
      BUGUN,
    );
    // Bugün yönetimden geri çağrılana akşam hatırlatması gitmez (günde tek hatırlatma).
    expect(g.map((x) => x.uid)).toEqual(["serili", "yeni", "sabahAldi", "dunGeriCagrildi"]);
    expect(g[0]!.mesaj.baslik + g[0]!.mesaj.govde).toContain("4");
  });
  it("susayan çiçek varsa mesaj onları anar (serili ve serisiz)", () => {
    const g = aksamGonderimleri(
      [abone("serili", { streak: { n: 2, last: "2026-12-15" }, susayan: 3 }), abone("yeni", { susayan: 1 })],
      BUGUN,
    );
    expect(g[0]!.mesaj.baslik).toBe("💧 2 günlük serin ve 3 susamış çiçeğin var");
    expect(g[1]!.mesaj.baslik + g[1]!.mesaj.govde).toMatch(/1 çiçe/);
    expect(g[1]!.mesaj.baslik + g[1]!.mesaj.govde).not.toContain("{");
  });
});

describe("aksamGonderimleri: seri koruma (seri ≥3)", () => {
  it("dondurma hazırsa bu geceyi kapattığını, değilse serinin bittiğini söyler", () => {
    const g = aksamGonderimleri(
      [
        abone("hazir", { streak: { n: 7, last: "2026-12-15" }, susayan: 2 }),
        abone("kullanmis", { streak: { n: 7, last: "2026-12-15", d: "2026-12-12" } }),
      ],
      BUGUN,
    );
    expect(g[0]!.mesaj.govde).toContain("dondurma kapatır");
    expect(g[1]!.mesaj.baslik).toBe("💧 7 günlük serin bu gece bitiyor");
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

describe("pazartesi: geçen haftanın rozetleri", () => {
  const PZT = "2026-12-21";
  const gun = (t: string) => String(Math.round(Date.parse(t + "T00:00:00Z") / 864e5));
  const gecenPzt = Number(gun("2026-12-14"));
  const yediGun = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [String(gecenPzt + i), { x: 10 }]));
  const lig = (sira: number | null, oyuncu: number, onceki: number | null = null) => [
    { bas: gecenPzt, sira, oyuncu },
    { bas: gecenPzt - 7, sira: onceki, oyuncu },
  ];

  it("lig ve Tam Hafta rozetleri, değer sırasıyla; uygulamadakiyle aynı kurallar", () => {
    expect(haftalikAday({ istat: yediGun, w: "2026-W51", lig: lig(1, 6, 5) }, PZT)).toEqual({
      ids: ["zirve-cicegi", "podyum-cicegi", "yukselen-filiz", "tam-hafta"],
      sira: 1,
      kazanc: 4,
    });
    // 5 kişiden az ligde Zirve/Podyum yok; 6 gün çalışan Tam Hafta almaz.
    const alti: Istat = { ...yediGun };
    delete alti[String(gecenPzt + 3)];
    expect(haftalikAday({ istat: alti, w: "2026-W51", lig: lig(1, 4) }, PZT)).toBeUndefined();
    // Yalnız cevap sayacı olan gün de etkin sayılır.
    alti[String(gecenPzt + 3)] = { b: { "0l": [1, 0, 0, 0, 0, 10] } };
    expect(haftalikAday({ istat: alti, w: "2026-W51" }, PZT)?.ids).toEqual(["tam-hafta"]);
  });

  it("pazartesi değilse, uygulama bu haftayı zaten denetlediyse ya da hiç denetlemediyse yok", () => {
    const g = { istat: yediGun, lig: lig(1, 6) };
    expect(haftalikAday({ ...g, w: "2026-W51" }, "2026-12-22")).toBeUndefined();
    expect(haftalikAday({ ...g, w: "2026-W52" }, PZT)).toBeUndefined();
    expect(haftalikAday(g, PZT)).toBeUndefined();
  });

  it("mesaj: tek rozet kendi metniyle, çok rozet sayılarak; özel gün aynı mesaja eklenir", () => {
    expect(haftalikMesaj({ ids: ["podyum-cicegi"], sira: 3 })).toEqual({
      baslik: "Podyum Çiçeği senin! 🏅",
      govde: "Geçen haftayı ligde 3. bitirdin. Rozetini almak için uygulamayı aç.",
    });
    const m = haftalikMesaj({ ids: ["zirve-cicegi", "podyum-cicegi", "tam-hafta"], sira: 1 });
    expect(m.baslik).toBe("Zirve Çiçeği senin! 🏔️");
    expect(m.govde).toMatch(/^Geçen hafta 3 rozet kazandın: Zirve Çiçeği, Podyum Çiçeği ve Tam Hafta\./);
    const ozel = ROZETLER.find((r) => r.id === "ogretmenime-cicek")!;
    expect(haftalikMesaj({ ids: ["tam-hafta"] }, ozel).govde).toContain("Bugün ayrıca Öğretmenler Günü");
  });

  it("sabah: haftalık rozeti olana onun mesajı, öbürlerine özel gün; günde bir mesaj", () => {
    // Öğretmenler Günü sabahı (haftalik alanını sunucu yalnız pazartesi doldurur; burada elle verildi).
    const ogretmen = "2027-11-24";
    const g = sabahGonderimleri(
      [
        abone("a", { haftalik: { ids: ["tam-hafta"] } }),
        abone("b"),
        abone("c", { haftalik: { ids: ["tam-hafta"] }, durum: { o: ogretmen } }),
      ],
      ogretmen,
    );
    expect(g.map((x) => [x.uid, x.mesaj.baslik])).toEqual([
      ["a", "Tam Hafta! 🌸"],
      ["b", "Bugün Öğretmenler Günü 🎉"],
    ]);
    // Özel gün yokken yalnız haftalık rozeti olana.
    expect(sabahGonderimleri([abone("a", { haftalik: { ids: ["tam-hafta"] } }), abone("b")], BUGUN)).toHaveLength(1);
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

describe("duyuruGonderimleri", () => {
  const d = { id: "2026-12-16", baslik: "Yeni", govde: "Neler yeni" };
  it("duyuruyu almamış her aboneye bir kez", () => {
    const g = duyuruGonderimleri(
      [abone("a"), abone("b", { durum: { d: "2026-12-16" } }), abone("c", { durum: { d: "2026-11-01", h: BUGUN } })],
      d,
    );
    expect(g.map((x) => x.uid)).toEqual(["a", "c"]);
    expect(g[0]!.mesaj).toEqual({ baslik: "Yeni", govde: "Neler yeni" });
  });
});

describe("oneriGosterilsinMi", () => {
  const temel = {
    girisli: true,
    cicekActi: true,
    destek: "var" as const,
    acik: false,
    izin: "default" as const,
    red: null,
    gun: 100,
  };
  it("girişli, ilk çiçeği açmış ve bildirimi kapalı kullanıcıya gösterilir", () => {
    expect(oneriGosterilsinMi(temel)).toBe(true);
  });
  it("misafire, çiçek açmamışa, desteklemeyen tarayıcıya, açık olana ve izni reddedene gösterilmez", () => {
    expect(oneriGosterilsinMi({ ...temel, girisli: false })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, cicekActi: false })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, destek: "yok" })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, destek: "ios-ana-ekran" })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, acik: true })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, izin: "denied" })).toBe(false);
  });
  it("'Şimdi değil'den sonra 7 gün gizlenir, iki redden sonra bir daha çıkmaz", () => {
    expect(oneriGosterilsinMi({ ...temel, red: { g: 95, n: 1 } })).toBe(false);
    expect(oneriGosterilsinMi({ ...temel, red: { g: 93, n: 1 } })).toBe(true);
    expect(oneriGosterilsinMi({ ...temel, red: { g: 50, n: 2 } })).toBe(false);
  });
});

describe("ana dili İngilizce olana İngilizce bildirim", () => {
  const TURKCE = /[çğıöşüÇĞİÖŞÜ]/;
  it("akşam hatırlatmalarının hepsi İngilizce", () => {
    for (let gun = 0; gun < 6; gun++)
      for (const [seri, susayan] of [
        [0, 0],
        [5, 0],
        [0, 2],
        [5, 2],
      ] as const) {
        const m = hatirlatmaMesaji(seri, gunEkle(BUGUN, gun), susayan, "en");
        expect(m.baslik + m.govde, JSON.stringify(m)).not.toMatch(TURKCE);
        expect(m.baslik + m.govde).not.toMatch(/\{\w+\}/);
      }
    expect(hatirlatmaMesaji(0, BUGUN, 0, "tr").baslik).toBe(hatirlatmaMesaji(0, BUGUN).baslik);
  });

  it("özel gün ve pazartesi mesajları İngilizce", () => {
    for (const id of Object.keys(OZEL_GUN_ADLARI)) {
      const m = ozelGunMesaji(
        ROZETLER.find((r) => r.id === id)!,
        "en",
      );
      expect(m.baslik + m.govde, id).not.toMatch(TURKCE);
    }
    const r = ROZETLER.find((x) => x.id === "kalpli-cicek")!;
    for (const ids of [
      ["zirve-cicegi"],
      ["podyum-cicegi"],
      ["yukselen-filiz"],
      ["tam-hafta"],
      ["podyum-cicegi", "tam-hafta"],
    ]) {
      const m = haftalikMesaj({ ids, sira: 2, kazanc: 4 }, r, "en");
      expect(m.baslik + m.govde, ids.join()).not.toMatch(TURKCE);
    }
    expect(haftalikMesaj({ ids: ["podyum-cicegi", "tam-hafta"] }, undefined, "en").govde).toBe(
      "You earned 2 badges last week: Podium Flower and Full Week. Open the app to collect your badge.",
    );
  });

  it("aboneye kendi dilinde gider; İngilizcesi olmayan duyuru İngilizce konuşana gitmez", () => {
    const g = aksamGonderimleri([abone("a"), abone("b", { dil: "en" })], BUGUN);
    expect(g[0]!.mesaj.baslik).toMatch(TURKCE);
    expect(g[1]!.mesaj.baslik).not.toMatch(TURKCE);
    const d = { id: "2026-12-16", baslik: "Yeni", govde: "Neler yeni" };
    expect(duyuruGonderimleri([abone("a"), abone("b", { dil: "en" })], d).map((x) => x.uid)).toEqual(["a"]);
    const g2 = duyuruGonderimleri([abone("a"), abone("b", { dil: "en" })], {
      ...d,
      en: { baslik: "New", govde: "What's new" },
    });
    expect(g2.map((x) => x.mesaj.baslik)).toEqual(["Yeni", "New"]);
  });
});

describe("gönderim ortamı", () => {
  it("yönetimden gönderim yalnız production'da (ya da Vercel dışında)", () => {
    expect(gonderimOrtamiUygunMu("production")).toBe(true);
    expect(gonderimOrtamiUygunMu("preview")).toBe(false);
    expect(gonderimOrtamiUygunMu("development")).toBe(false);
    expect(gonderimOrtamiUygunMu(undefined)).toBe(true);
  });
});
