import { describe, expect, it } from "vitest";
import type { PaketIskeleti } from "@/lib/icerik/sema";
import { hucre, kullanicilarCsv } from "./csv";
import { filtreCoz, filtreParametreleri, filtrele, HAZIR_GRUPLAR, sayfala, sirala } from "./filtre";
import { beceriAnalizi, genelBakis, ogrenmeAnalizi, siralamaTablosu } from "./metrikler";
import { baskinBeceri, beceriOranlari, icerikDizini, ozetCikar, type HamKullanici } from "./ozet";
import { etiketleriCoz, KampanyaSema, kampanyaGorunenDurum, katla } from "./yonetimTipleri";
import { aralikCoz, gunNoTz, gunTarihi, kovalar, tarihGun } from "./zaman";

// 2 seviye × 2 çiçek × 2 yaprak'lık küçük içerik (gerçek içerikle aynı anahtar biçimi).
const paket: PaketIskeleti = {
  kaynakDil: "tr",
  hedefDil: "en",
  seviyeler: [
    {
      ad: "Tohum",
      cef: "A1",
      kaliplar: [
        { grup: "Flower 01 | Tanış", kalip: "I am", ogeler: [{ kelime: "happy" }, { kelime: "tired" }] },
        { grup: "Flower 02 | Ev", kalip: "I have", ogeler: [{ kelime: "a cat" }, { kelime: "a dog" }] },
      ],
    },
    {
      ad: "Filiz",
      cef: "A2",
      kaliplar: [
        { grup: "Flower 01 | Geçmiş", kalip: "I was", ogeler: [{ kelime: "there" }, { kelime: "late" }] },
        { grup: "Flower 02 | Plan", kalip: "I will", ogeler: [{ kelime: "go" }, { kelime: "stay" }] },
      ],
    },
  ],
};
const dizin = icerikDizini(paket);

// 2026-12-11 12:00 Türkiye saati
const SIMDI = Date.parse("2026-12-11T09:00:00Z");
const BUGUN = gunNoTz(SIMDI);
const gun = (fark: number) => BUGUN - fark;
const ms = (fark: number) => SIMDI - fark * 864e5;

const ham = (d: Partial<HamKullanici> & { uid: string }): HamKullanici => ({
  eposta: `${d.uid}@ornek.com`,
  ad: null,
  dogrulandi: true,
  devreDisi: false,
  saglayicilar: ["google.com"],
  olusturma: ms(10),
  sonGiris: ms(10),
  sonYenileme: null,
  rol: null,
  belge: null,
  belgeGuncelleme: null,
  istat: null,
  etiketler: [],
  ...d,
});

const ayse = ozetCikar(
  ham({
    uid: "ayse",
    olusturma: ms(20),
    sonGiris: ms(0),
    belge: {
      xp: 350,
      profile: { u: "Ayşe" },
      mode: "writing",
      streak: { n: 4, last: gunTarihi(BUGUN) },
      done: {
        "0|Flower 01 | Tanış|I am happy": gun(0),
        "0|Flower 01 | Tanış|I am tired": gun(1),
        "0|Flower 02 | Ev|I have a cat": 1,
        "0|Flower 02 | Ev|I have a dog": gun(0),
        "1|Flower 01 | Geçmiş|I was there": gun(0),
        "eski|anahtar": gun(0),
      },
    },
    istat: {
      [gun(0)]: { x: 60, b: { "0w": [3, 2, 1, 1, 1, 90], "1s": [1, 0, 0, 1, 0, 10] } },
      [gun(3)]: { x: 10, b: { "0r": [1, 0, 0, 0, 0, 5] } },
    },
    etiketler: ["VIP"],
  }),
  dizin,
  SIMDI,
);
const mehmet = ozetCikar(
  ham({
    uid: "mehmet",
    olusturma: ms(2),
    sonGiris: ms(2),
    belge: { xp: 20, done: { "I am happy": gun(2) }, streak: { n: 2, last: gunTarihi(gun(2)) } },
  }),
  dizin,
  SIMDI,
);
const can = ozetCikar(ham({ uid: "can", olusturma: ms(45), sonGiris: ms(40), devreDisi: false }), dizin, SIMDI);
const liste = [ayse, mehmet, can];

describe("zaman", () => {
  it("Türkiye saatine göre gün sayar ve aralık çözer", () => {
    expect(gunTarihi(BUGUN)).toBe("2026-12-11");
    expect(gunNoTz(Date.parse("2026-12-10T21:30:00Z"))).toBe(BUGUN); // TR'de 11 Aralık 00:30
    expect(tarihGun("2026-12-11")).toBe(BUGUN);
    expect(tarihGun("11.12.2026")).toBeNull();
    expect(aralikCoz({}, BUGUN)).toMatchObject({ kod: "30", bas: BUGUN - 29, bit: BUGUN });
    expect(aralikCoz({ aralik: "bugun" }, BUGUN)).toMatchObject({ bas: BUGUN, bit: BUGUN });
    const o = aralikCoz({ aralik: "ozel", bas: "2026-12-20", bit: "2026-12-01" }, BUGUN);
    expect([o.bas, o.bit]).toEqual([tarihGun("2026-12-01"), BUGUN]); // ters çevrilir, gelecek kırpılır
    expect(kovalar(aralikCoz({ aralik: "365" }, BUGUN), "ay")).toHaveLength(13);
  });
});

describe("kullanıcı özeti", () => {
  it("yalnızca içerikte olan yaprakları sayar, çiçek ve seviye hesaplar", () => {
    expect(ayse.ad).toBe("Ayşe");
    expect(ayse.yaprak).toBe(5); // eski|anahtar sayılmaz
    expect(ayse.cicek).toBe(2); // Tohum'un iki çiçeği tamam
    expect(ayse.seviye).toBe(1); // Tohum'un %70'i bitti → Filiz açık
    expect(ayse.cef).toBe("A2");
    expect(ayse.seviyeOrani).toBe(25);
    expect(ayse.seri).toBe(4);
    expect(ayse.sonOgrenmeGun).toBe(BUGUN);
    expect(ayse.durum).toBe("aktif");
    expect(ayse.cicekYapraklari).toEqual({ 0: 2, 1: 2, 2: 1 });
    expect(ayse.enIleri).toMatchObject({ seviye: 1, sira: 0 });
    expect(ayse.sulama[BUGUN]).toBe(3); // tarihi bilinmeyen "1" ve içerikte olmayan anahtar sayılmaz
  });

  it("eski Tohum anahtarını sayar, eski seriyi sıfır gösterir", () => {
    expect(mehmet.yaprak).toBe(1);
    expect(mehmet.seri).toBe(0);
    expect(mehmet.seviye).toBe(0);
  });

  it("ilerleme belgesi olmayan kullanıcı boş ve pasif", () => {
    expect(can).toMatchObject({ bulut: false, xp: 0, yaprak: 0, durum: "pasif", sonOgrenmeGun: null });
  });

  it("beceri toplamları ve oranları", () => {
    expect(ayse.beceri.writing).toEqual({ dogru: 3, yanlis: 2, atlanan: 1, baslanan: 1, biten: 1, saniye: 90 });
    const o = beceriOranlari(ayse.beceri.writing);
    expect(o.basari).toBeCloseTo(0.6);
    expect(o.atlama).toBeCloseTo(0.25);
    expect(o.yarim).toBe(0);
    expect(beceriOranlari(ayse.beceri.listening).basari).toBeNull();
    expect(baskinBeceri(ayse)).toBe("writing");
    expect(baskinBeceri(can)).toBeNull();
  });
});

describe("filtre", () => {
  it("adres parametrelerini doğrular, geçersizleri yok sayar", () => {
    const f = filtreCoz({ q: " ay ", seviye: "7", xpMin: "100", beceri: "writing", durum: "x", cokBeceri: "1" }, BUGUN);
    expect(f).toEqual({ q: "ay", xpMin: 100, beceri: "writing", cokBeceri: true });
    expect(filtreParametreleri(filtreCoz({ kayitBas: "2026-12-01", dusuk: "1" }, BUGUN))).toEqual({
      kayitBas: "2026-12-01",
      dusuk: "1",
    });
  });

  it("birden çok filtreyi birlikte uygular", () => {
    const uid = (p: Record<string, string>) => filtrele(liste, filtreCoz(p, BUGUN), BUGUN).map((o) => o.uid);
    expect(uid({ q: "AYŞE" })).toEqual(["ayse"]);
    expect(uid({ q: "ornek.com", xpMin: "10" })).toEqual(["ayse", "mehmet"]);
    expect(uid({ sonAktif: "1" })).toEqual(["ayse"]);
    expect(uid({ pasifGun: "30" })).toEqual(["can"]);
    expect(uid({ seviye: "1", beceri: "speaking" })).toEqual(["ayse"]);
    expect(uid({ cokBeceri: "1" })).toEqual(["ayse"]);
    expect(uid({ yogun: "writing" })).toEqual(["ayse"]);
    expect(uid({ etiket: "vip" })).toEqual(["ayse"]);
    expect(uid({ kayitBas: gunTarihi(gun(7)) })).toEqual(["mehmet"]);
    expect(uid({ grup: "yeni" })).toEqual(["mehmet"]);
    expect(uid({ grup: "duzenli" })).toEqual(["ayse"]);
  });

  it("zorlanan: en az 10 deneme ve %60 altı başarı ister", () => {
    const zor = ozetCikar(ham({ uid: "zor", istat: { [gun(0)]: { b: { "0s": [4, 8, 0, 0, 0, 0] } } } }), dizin, SIMDI);
    const az = ozetCikar(ham({ uid: "az", istat: { [gun(0)]: { b: { "0s": [0, 5, 0, 0, 0, 0] } } } }), dizin, SIMDI);
    const f = filtreCoz({ dusuk: "1" }, BUGUN);
    expect(filtrele([zor, az, ayse], f, BUGUN).map((o) => o.uid)).toEqual(["zor"]);
    expect(filtrele([zor], filtreCoz({ dusuk: "1", beceri: "writing" }, BUGUN), BUGUN)).toEqual([]);
  });

  it("her hazır grup çalışır", () => {
    for (const g of HAZIR_GRUPLAR) expect(() => filtrele(liste, g.filtre(BUGUN), BUGUN)).not.toThrow();
  });

  it("sıralar ve sayfalar", () => {
    expect(sirala(liste, "xp", "azalan").map((o) => o.uid)).toEqual(["ayse", "mehmet", "can"]);
    expect(sirala(liste, "xp", "artan").map((o) => o.uid)).toEqual(["can", "mehmet", "ayse"]);
    expect(sirala(liste, "bilinmeyen", undefined)[0]!.uid).toBe("mehmet"); // varsayılan: en yeni kayıt
    expect(sayfala([1, 2, 3, 4, 5], 9, 2)).toEqual({ sayfa: 3, sayfaSayisi: 3, ogeler: [5], toplam: 5 });
    expect(sayfala([], 1, 2)).toMatchObject({ sayfa: 1, sayfaSayisi: 1, ogeler: [] });
  });
});

describe("metrikler", () => {
  it("genel bakış gerçek değerlerden hesaplanır", () => {
    const m = genelBakis(liste, aralikCoz({ aralik: "7" }, BUGUN), BUGUN);
    expect(m.kullanici).toMatchObject({ toplam: 3, bugun: 0, son7: 1, son30: 2, aralik: 1, onceki: 0, artis: null });
    expect(m.kullanici).toMatchObject({ dau: 1, wau: 2, mau: 2, bugunCalisan: 1, aktif: 2, pasif: 1 });
    expect(m.kullanici.sonGirisler.map((o) => o.uid)).toEqual(["ayse", "mehmet", "can"]);
    expect(m.ogrenme).toMatchObject({ yaprak: 6, cicek: 2, xp: 370, aralikXp: 70, oturum: 2, enUzunSeri: 4 });
    expect(m.ogrenme.istatBaslangici).toBe(gun(3));
    expect(m.ogrenme.geriDonus.g7).toEqual({ oran: 50, taban: 2 });
    expect(m.grafik.kayit.reduce((t, n) => t + n.deger, 0)).toBe(1);
    expect(m.grafik.toplamKullanici.at(-1)!.deger).toBe(3);
    expect(m.grafik.ogrenen.at(-1)!.deger).toBe(1);
    expect(m.grafik.xp.reduce((t, n) => t + n.deger, 0)).toBe(70);
  });

  it("öğrenme analizi", () => {
    const a = ogrenmeAnalizi(liste, dizin, BUGUN);
    expect(a.seviyeDagilimi.map((s) => [s.deger, s.ulasan])).toEqual([
      [2, 3],
      [1, 1],
    ]);
    expect(a.cicekler[0]).toMatchObject({ baslayan: 2, biten: 1 });
    expect(a.baslananCicekSayisi).toBe(3);
  });

  it("beceri analizi seviye süzgeciyle", () => {
    const a = beceriAnalizi(liste, dizin, aralikCoz({ aralik: "7" }, BUGUN));
    const w = a.satirlar.find((s) => s.beceri === "writing")!;
    expect(w).toMatchObject({ dogru: 3, yanlis: 2, kullanici: 1 });
    expect(a.matris[1]!.hucreler.find((h) => h.beceri === "speaking")!.kullanici).toBe(1);
    expect(a.tercih.find((t) => t.beceri === "writing")!.deger).toBe(1);
    const sadeceFiliz = beceriAnalizi(liste, dizin, aralikCoz({ aralik: "7" }, BUGUN), 1);
    expect(sadeceFiliz.satirlar.find((s) => s.beceri === "writing")!.dogru).toBe(0);
    expect(sadeceFiliz.satirlar.find((s) => s.beceri === "speaking")!.dogru).toBe(1);
  });

  it("sıralamalar", () => {
    expect(siralamaTablosu(liste, BUGUN, "7", "xp").map((x) => x.o.uid)).toEqual(["ayse", "mehmet"]);
    expect(siralamaTablosu(liste, BUGUN, "7", "donemXp")[0]).toMatchObject({ donemXp: 70 });
    expect(siralamaTablosu(liste, BUGUN, "7", "gun")[0]).toMatchObject({ gun: 2 });
    expect(siralamaTablosu(liste, BUGUN, "7", "writing")[0]!.beceri.writing.dogru).toBe(3);
    expect(siralamaTablosu(liste, BUGUN, "tum", "xp", 0).map((x) => x.o.uid)).toEqual(["mehmet"]);
  });
});

describe("CSV", () => {
  it("ayraç, tırnak ve formül enjeksiyonuna karşı kaçırır", () => {
    expect(hucre('a;"b"')).toBe('"a;""b"""');
    expect(hucre("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(hucre(null)).toBe("");
    const csv = kullanicilarCsv([ayse]);
    expect(csv.startsWith("﻿Ad;E-posta")).toBe(true);
    expect(csv).toContain("Ayşe;ayse@ornek.com");
  });
});

describe("yönetim tipleri", () => {
  it("etiketleri temizler", () => {
    expect(etiketleriCoz(" VIP, vip ,  öğretmen  , , İzmir, izmir")).toEqual(["VIP", "öğretmen", "İzmir"]);
    expect(katla("VIP")).toBe(katla("vip"));
    expect(katla("AYŞE IŞIK")).toBe(katla("ayşe ışık"));
  });

  it("kampanya formunu doğrular ve durumu hesaplar", () => {
    const k = {
      ad: "Geri dön",
      hedefTur: "grup",
      hedefKod: "pasif7",
      baslangic: "2026-12-01",
      bitis: "2026-12-31",
      durum: "aktif",
    };
    expect(KampanyaSema.safeParse(k).success).toBe(true);
    expect(KampanyaSema.safeParse({ ...k, bitis: "2026-11-01" }).success).toBe(false);
    expect(KampanyaSema.safeParse({ ...k, hedefKod: "" }).success).toBe(false);
    expect(KampanyaSema.safeParse({ ...k, hedefTur: "hepsi", hedefKod: "" }).success).toBe(true);
    expect(kampanyaGorunenDurum({ durum: "aktif", baslangic: "2026-12-01", bitis: "2026-12-10" }, "2026-12-11")).toBe(
      "Sona erdi",
    );
    expect(kampanyaGorunenDurum({ durum: "aktif", baslangic: "2026-12-12", bitis: "2026-12-20" }, "2026-12-11")).toBe(
      "Planlandı",
    );
    expect(kampanyaGorunenDurum({ durum: "taslak", baslangic: "2026-12-01", bitis: "2026-12-20" }, "2026-12-11")).toBe(
      "Taslak",
    );
  });
});
