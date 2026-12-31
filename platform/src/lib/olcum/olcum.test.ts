import { describe, expect, it } from "vitest";
import {
  anahtarCoz,
  calismaGunu,
  cicekSayisi,
  dilBasinaBirKez,
  olcumYazilsinMi,
  degerSuz,
  girisYontemi,
  huniOzeti,
  kaynakAnahtari,
  kaynakHunisi,
  kaynakSuz,
  kaynakDegeri,
  olayCoz,
  sayacAnahtari,
  sonrakiGun,
  trGunu,
  utmOku,
} from "./olcum";

describe("huni sayacı", () => {
  it("yalnız bilinen olaylar; değer süzülür (nokta, boşluk, büyük harf yok)", () => {
    expect(olayCoz({ ad: "kayit_oldu", deger: "Google/CPC/Kış 2026" })).toEqual({
      ad: "kayit_oldu",
      deger: "google/cpc/k_2026",
      kaynak: "yok",
    });
    expect(olayCoz({ ad: "baska" })).toBe(null);
    expect(olayCoz("x")).toBe(null);
    expect(olayCoz({ ad: "giris_yapti", deger: { e: "a@b.c" } })).toEqual({
      ad: "giris_yapti",
      deger: "",
      kaynak: "yok",
    });
    expect(degerSuz("a.b@c.com")).toBe("a_b_c_com");
    expect(degerSuz("x".repeat(100))).toHaveLength(60);
  });

  it("anahtar kurulur ve geri ayrılır", () => {
    expect(sayacAnahtari("dil_secti", "es")).toBe("dil_secti|es");
    expect(sayacAnahtari("giris_yapti", "")).toBe("giris_yapti");
    expect(anahtarCoz("kayit_oldu|ig/social/-")).toEqual({ ad: "kayit_oldu", deger: "ig/social/-" });
    expect(anahtarCoz("yds_ilk")).toEqual({ ad: "yds_ilk", deger: "" });
  });

  it("Türkiye günü ve ertesi gün", () => {
    expect(trGunu(new Date("2026-12-21T22:30:00Z"))).toBe("2026-12-22");
    expect(trGunu(new Date("2026-12-21T20:30:00Z"))).toBe("2026-12-21");
    expect(sonrakiGun("2026-12-31")).toBe("2027-01-01");
  });

  it("UTM: yalnız üç alan, süzülmüş; yoksa null", () => {
    expect(utmOku("https://pollangu.com/?utm_source=Instagram&utm_medium=reel&utm_campaign=yds/ocak&fbclid=x")).toEqual(
      { s: "instagram", m: "reel", c: "yds_ocak" },
    );
    expect(utmOku("https://pollangu.com/app")).toBe(null);
    expect(kaynakDegeri({ s: "instagram", m: "", c: "" })).toBe("instagram/-/-");
    expect(kaynakDegeri(null)).toBe("yok");
  });

  it("ertesi gün dönüşü: ilk gün kaydedilir, yalnız tam ertesi gün ve bir kez", () => {
    let r = calismaGunu({}, "2026-12-21");
    expect(r).toEqual({ durum: { i: "2026-12-21" }, olay: false });
    expect(calismaGunu(r.durum, "2026-12-21").olay).toBe(false);
    expect(calismaGunu(r.durum, "2026-12-23").olay).toBe(false);
    r = calismaGunu(r.durum, "2026-12-22");
    expect(r.olay).toBe(true);
    expect(calismaGunu(r.durum, "2026-12-22").olay).toBe(false);
  });

  it("çiçek sayısı: ilk gözlem taban; artış kadar olay; ilk bitiş bir kez", () => {
    let r = cicekSayisi({}, "en", 0);
    expect(r).toMatchObject({ yeni: 0, ilk: false });
    r = cicekSayisi(r.durum, "en", 1);
    expect(r).toMatchObject({ yeni: 1, ilk: true });
    r = cicekSayisi(r.durum, "en", 3);
    expect(r).toMatchObject({ yeni: 2, ilk: false });
    expect(cicekSayisi(r.durum, "en", 3).yeni).toBe(0);
    // Eski kullanıcı: ilk gözlemde 40 çiçek sayılmaz.
    expect(cicekSayisi({}, "es", 40)).toMatchObject({ yeni: 0, ilk: false });
    // Başka dilde ilk çiçek o dilin "ilk çiçeği" olarak ayrıca sayılır (dil başına bir kez).
    const es = cicekSayisi(cicekSayisi(r.durum, "es", 0).durum, "es", 1);
    expect(es).toMatchObject({ yeni: 1, ilk: true });
    expect(cicekSayisi(cicekSayisi(es.durum, "es", 0).durum, "es", 1).ilk).toBe(false);
    // Geçiş: eski dilsiz kayıt, gözlenen dile sayılmış kabul edilir.
    const eski = cicekSayisi({ b: ["ilk_cicek_bitti"], c: { de: 0 } }, "de", 1);
    expect(eski).toMatchObject({ yeni: 1, ilk: false });
    expect(eski.durum.b).toEqual(["ilk_cicek_bitti:de"]);
  });
});

describe("huni özeti", () => {
  it("günleri toplar, değerleri kırar, huni sırasını korur", () => {
    const o = huniOzeti([
      { gun: "2026-12-21", s: { "dil_secti|en": 3, "dil_secti|es": 1, giris_yapti: 2 } },
      { gun: "2026-12-22", s: { "dil_secti|en": 2, "kayit_oldu|yok": 1, "kayit_oldu|ig/reel/-": 4 } },
    ]);
    expect(o[0]).toEqual({
      ad: "dil_secti",
      toplam: 6,
      kirilim: [
        { deger: "en", sayi: 5 },
        { deger: "es", sayi: 1 },
      ],
    });
    expect(o.find((x) => x.ad === "kayit_oldu")!.kirilim[0]).toEqual({ deger: "ig/reel/-", sayi: 4 });
    expect(o.find((x) => x.ad === "giris_yapti")).toEqual({ ad: "giris_yapti", toplam: 2, kirilim: [] });
    expect(o.find((x) => x.ad === "yds_ilk")!.toplam).toBe(0);
  });
});

describe("kaynağa göre huni", () => {
  it("kaynak süzülür; yalnız huni adımları kaynakla sayılır", () => {
    expect(kaynakSuz("Instagram")).toBe("instagram");
    expect(kaynakSuz("a/b")).toBe("a_b");
    expect(kaynakSuz("")).toBe("yok");
    expect(kaynakSuz({ e: "x" })).toBe("yok");
    expect(olayCoz({ ad: "dil_secti", deger: "en", k: "Google" })?.kaynak).toBe("google");
    expect(kaynakAnahtari("ilk_cicek_basladi", "google")).toBe("ilk_cicek_basladi|google");
    expect(kaynakAnahtari("kayit_oldu", "")).toBe("kayit_oldu|yok");
    expect(kaynakAnahtari("giris_yapti", "google")).toBe(null);
    expect(kaynakAnahtari("cicek_bitti", "google")).toBe(null);
  });

  it("günleri kaynak başına toplar, çok dil seçen başta; k olmayan eski günler boş", () => {
    const o = kaynakHunisi([
      { gun: "2026-12-25", s: { "dil_secti|en": 9 } },
      { gun: "2026-12-26", s: {}, k: { "dil_secti|yok": 2, "dil_secti|instagram": 5, "kayit_oldu|instagram": 1 } },
      { gun: "2026-12-27", s: {}, k: { "ilk_cicek_basladi|instagram": 3, "giris_yapti|instagram": 7, bozuk: 1 } },
    ]);
    expect(o.map((x) => x.kaynak)).toEqual(["instagram", "yok"]);
    expect(o[0]!.sayilar).toEqual({
      dil_secti: 5,
      test_basladi: 0,
      test_bitti: 0,
      ilk_cicek_basladi: 3,
      ilk_cicek_bitti: 0,
      kayit_oldu: 1,
      ertesi_gun_dondu: 0,
    });
    expect(kaynakHunisi([{ gun: "2026-12-25", s: { "dil_secti|en": 1 } }])).toEqual([]);
  });
});

describe("cihaz + dil başına bir kez", () => {
  it("aynı dilde bir kez, öbür dilde yeniden", () => {
    let r = dilBasinaBirKez({}, "dil_secti", "en");
    expect(r.gonder).toBe(true);
    r = dilBasinaBirKez(r.durum, "dil_secti", "en");
    expect(r.gonder).toBe(false);
    r = dilBasinaBirKez(r.durum, "dil_secti", "es");
    expect(r.gonder).toBe(true);
    expect(r.durum.b).toEqual(["dil_secti:en", "dil_secti:es"]);
  });

  it("eski dilsiz ilk çiçek kaydı ilk gözlenen dile aktarılır, öbür diller sayılır", () => {
    let r = dilBasinaBirKez({ b: ["ilk_cicek_basladi", "kovan_ilk"] }, "ilk_cicek_basladi", "en");
    expect(r.gonder).toBe(false);
    expect(r.durum.b).toEqual(["kovan_ilk", "ilk_cicek_basladi:en"]);
    r = dilBasinaBirKez(r.durum, "ilk_cicek_basladi", "es");
    expect(r.gonder).toBe(true);
    // Test olaylarının eski kaydı yok: dilsiz başka bir ad aktarılmaz.
    expect(dilBasinaBirKez({ b: ["test_basladi"] }, "test_basladi", "en").gonder).toBe(true);
  });

  it("sayaç yalnız production'da (ya da Vercel dışında) yazar", () => {
    expect(olcumYazilsinMi("production")).toBe(true);
    expect(olcumYazilsinMi("preview")).toBe(false);
    expect(olcumYazilsinMi("development")).toBe(false);
    expect(olcumYazilsinMi(undefined)).toBe(true);
  });
});

describe("girisYontemi", () => {
  it("sağlayıcıdan google / eposta, uygulamada _uygulama ekli", () => {
    expect(girisYontemi("google.com", false)).toBe("google");
    expect(girisYontemi("password", false)).toBe("eposta");
    expect(girisYontemi("google.com", true)).toBe("google_uygulama");
    expect(girisYontemi(undefined, false)).toBe("diger");
    // Sayaç değeri olarak süzgeçten değişmeden geçer.
    expect(degerSuz(girisYontemi("password", true))).toBe("eposta_uygulama");
  });
});
