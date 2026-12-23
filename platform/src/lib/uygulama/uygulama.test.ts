import { describe, expect, it } from "vitest";
import {
  BULUT_ALANLARI,
  bosKayit,
  bulutBelgesi,
  kayitBirlestir,
  kayitOku,
  oncedenCalisti,
  yedekKodu,
  yedektenYukle,
  type Kayit,
  birlesecekYerel,
  kayitCoz,
  kursDegistir,
} from "./kayit";
import trEn from "../../../icerik/tr-en.json";
import {
  kanitlananSeviye,
  SEVIYE_TESTI,
  seviyeSonuclari,
  seviyeTestiSorulari,
  TEST_SEVIYELERI,
  testCevabiDogruMu,
  testSeviyesi,
} from "./seviyeTesti";
import { normalize } from "@/lib/ogrenme/cevap";
import { karistir, satirlaraBol, yaprakSirasi } from "./yardimci";

describe("kayıt", () => {
  it("boş ya da bozuk depoda boş kayıt döner", () => {
    expect(kayitOku(null)).toEqual(bosKayit());
    expect(kayitOku("{bozuk")).toEqual(bosKayit());
    expect(kayitOku('{"xp":"çok"}')).toEqual(bosKayit());
  });
  it("eski sitenin kaydını alanlarıyla birlikte okur", () => {
    const eski = { xp: 40, lang: "en", done: { "0|G|I know": 1 }, guest: 1, streak: { n: 2, last: "2026-12-09" } };
    expect(kayitOku(JSON.stringify(eski))).toEqual(eski);
  });
  it("geçersiz beceri modunu atar", () => {
    expect(kayitOku('{"xp":0,"done":{},"mode":"uçmak"}').mode).toBeUndefined();
  });
});

describe("yedek kodu", () => {
  const k: Kayit = { ...bosKayit(), xp: 30, done: { a: 1 }, profile: { u: "Çağrı Işık" } };
  it("gidiş-dönüş aynı kaydı verir (Türkçe karakterlerle)", () => {
    expect(yedektenYukle(yedekKodu(k))).toEqual(k);
  });
  it("eski sitenin ürettiği kodla aynıdır", () => {
    const eskiKod = Buffer.from(JSON.stringify(k), "utf8").toString("base64");
    expect(yedekKodu(k)).toBe(eskiKod);
  });
  it("geçersiz kodu reddeder", () => {
    expect(yedektenYukle("bu bir kod değil")).toBeNull();
    expect(yedektenYukle(btoa('{"xp":1}'))).toBeNull();
  });
});

describe("seviye testi", () => {
  const icerik = trEn.seviyeler;
  const hepsi = (ok: boolean) => SEVIYE_TESTI.map(() => ok);
  /** İlk `n` seviyenin bütün soruları doğru. */
  const ilk = (n: number) => SEVIYE_TESTI.map((s) => s.seviye < n);

  it("15 soru: her seviyeden 3, sıra kolaydan zora, tam 3 konuşma", () => {
    expect(SEVIYE_TESTI).toHaveLength(15);
    expect(SEVIYE_TESTI.map((s) => s.seviye)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
    expect(SEVIYE_TESTI.filter((s) => s.tur === "konusma")).toHaveLength(3);
    expect(TEST_SEVIYELERI).toEqual(icerik.map((s) => s.ad));
  });
  it("her soru ders içeriğindeki bir çiçekten gelir ve cevabı o cümledir", () => {
    for (const s of SEVIYE_TESTI) {
      const kaynak = s.kaynak;
      if (!kaynak) throw new Error("İngilizce testte kaynak zorunlu");
      const cicek = icerik[s.seviye]!.kaliplar.find((k) => k.kalip === kaynak.kalip);
      expect(cicek, kaynak.kalip).toBeDefined();
      const oge = cicek!.ogeler.find((o) => o.kelime === kaynak.kelime);
      expect(oge, kaynak.kelime).toBeDefined();
      const tam = `${kaynak.kalip} ${kaynak.kelime}`;
      expect(tam.startsWith(s.kalip.replace(/\s*…$/, ""))).toBe(true);
      if (s.tur === "secim") {
        expect(new Set(s.secenekler).size).toBe(8);
        expect(`${s.kalip.replace(/\s*…$/, "")} ${s.secenekler[s.cevap]}`).toBe(tam);
      } else {
        expect(s.cevaplar[0]).toBe(tam);
        expect(testCevabiDogruMu(s, [tam])).toBe(true);
      }
    }
  });
  it("yazım payı var ama sınanan dilbilgisi esnemez", () => {
    const s = (i: number) => SEVIYE_TESTI[i]!;
    expect(testCevabiDogruMu(s(2), ["i dont have a car"])).toBe(true);
    expect(testCevabiDogruMu(s(2), ["I have a car"])).toBe(false);
    expect(testCevabiDogruMu(s(7), ["I have known her since ten years"])).toBe(false);
    expect(testCevabiDogruMu(s(13), ["Under no circumstances you should share your password"])).toBe(false);
    expect(testCevabiDogruMu(s(13), ["Under no circumstances should you share your pasword"])).toBe(true);
    expect(testCevabiDogruMu(s(8), ["I wish I can speak French"], true)).toBe(false);
    expect(testCevabiDogruMu(s(8), ["I wish I can speak French", "I wish I could speak French"], true)).toBe(true);
  });
  it("seviye, arka arkaya kanıtlanan seviyelerin bir üstüdür", () => {
    expect(testSeviyesi(hepsi(false))).toBe(0);
    expect(testSeviyesi(ilk(1))).toBe(1);
    expect(testSeviyesi(ilk(3))).toBe(3);
    expect(testSeviyesi(ilk(4))).toBe(4);
    expect(testSeviyesi(hepsi(true))).toBe(4);
    expect(kanitlananSeviye(hepsi(true))).toBe(5);
  });
  it("bir seviyeyi geçmek için 2/3 doğru ve en az biri yazma/konuşma olmalı", () => {
    // Tohum: iki seçim doğru, yazma yanlış → tahminle geçilmez.
    const yalnizSecim = SEVIYE_TESTI.map((s) => s.tur === "secim");
    expect(seviyeSonuclari(yalnizSecim)[0]).toEqual({ gecti: false, dogru: 2 });
    expect(testSeviyesi(yalnizSecim)).toBe(0);
    // Tohum: bir seçim + yazma → geçer.
    const d = hepsi(false);
    d[0] = d[2] = true;
    expect(seviyeSonuclari(d)[0]!.gecti).toBe(true);
  });
  it("aradaki bir seviye kanıtlanamazsa üstteki doğrular sayılmaz", () => {
    const d = SEVIYE_TESTI.map((s) => s.seviye !== 1);
    expect(testSeviyesi(d)).toBe(1);
  });
});

describe("öbür dillerin seviye testleri (icerik/seviye-testi)", () => {
  const KURSLAR: [string, string][] = [
    ["tr", "es"],
    ["tr", "fr"],
    ["tr", "de"],
    ["tr", "it"],
    ["tr", "ru"],
    ["tr", "ar"],
    ["en", "tr"],
  ];
  it.each(KURSLAR)("%s>%s: 15 soru, her seviyeden 3, tam 3 konuşma, kabul edilen cevaplar doğru", (ana, hedef) => {
    const t = seviyeTestiSorulari(ana, hedef)!;
    expect(t).toHaveLength(15);
    expect(t.map((s) => s.seviye)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
    expect(t.filter((s) => s.tur === "konusma")).toHaveLength(3);
    for (const s of t) {
      expect(s.tr.length, s.kalip).toBeGreaterThan(0);
      expect(s.cumle, s.kalip).toBeTruthy();
      if (s.tur === "secim") {
        expect(new Set(s.secenekler).size).toBe(8);
        // Aksanlar atılınca da çeldirici doğru cevapla aynı olmamalı.
        const dogru = normalize(s.secenekler[s.cevap]!);
        expect(s.secenekler.filter((v) => normalize(v) === dogru)).toHaveLength(1);
      } else {
        expect(s.yapraklar).toHaveLength(7);
        for (const k of s.cevaplar) expect(testCevabiDogruMu(s, [k]), k).toBe(true);
        expect(testCevabiDogruMu(s, [s.cumle!]), s.cumle).toBe(true);
        // Kalıbı yazmadan yalnız devamını yazan da doğru sayılır.
        expect(testCevabiDogruMu(s, [s.gizli!]), s.gizli).toBe(true);
        expect(testCevabiDogruMu(s, ["xyz"])).toBe(false);
      }
      if (hedef === "ru" || hedef === "ar") expect(s.okunus, s.kalip).toBeTruthy();
    }
  });
  it("aksan, büyük harf ve noktalama farkı sayılmaz; yaprak ortada ya da başta olabilir", () => {
    const es = seviyeTestiSorulari("tr", "es")!;
    expect(testCevabiDogruMu(es[8]!, ["ojala tuviera mas tiempo libre!"], true)).toBe(true);
    const tr = seviyeTestiSorulari("en", "tr")!;
    expect(testCevabiDogruMu(tr[2]!, ["maalesef hic arabam yok"])).toBe(true);
    expect(testCevabiDogruMu(tr[7]!, ["iki yildir"])).toBe(true);
    expect(testCevabiDogruMu(tr[14]!, ["erken cikmam"], true)).toBe(true);
    const ar = seviyeTestiSorulari("tr", "ar")!;
    expect(testCevabiDogruMu(ar[2]!, ["ليس عندي سيارة"])).toBe(true);
  });
  it("İngilizce testi değişmedi; testi olmayan kurs null", () => {
    expect(seviyeTestiSorulari("tr", "en")).toBe(SEVIYE_TESTI);
    expect(seviyeTestiSorulari("en", "es")).toBeNull();
  });
});

describe("yardımcılar", () => {
  it("yaprak sırası tepeden iki yana açılır", () => {
    expect(yaprakSirasi(8)).toEqual([0, 1, 7, 2, 6, 3, 5, 4]);
    expect(yaprakSirasi(5)).toEqual([0, 1, 4, 2, 3]);
    expect(new Set(yaprakSirasi(9)).size).toBe(9);
  });
  it("karıştırma aynı öğeleri korur", () => {
    expect(karistir([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]);
  });
  it("satırlara böler", () => {
    expect(satirlaraBol("I would like to", 8)).toEqual(["I would", "like to"]);
    expect(satirlaraBol("I", 8)).toEqual(["I"]);
  });
});

describe("bulut eşitleme", () => {
  it("birleştirmede tamamlananlar birleşir, xp büyük olan, bulut alanları öncelikli", () => {
    const yerel = { ...bosKayit(), xp: 50, done: { a: 1 }, guest: 1 as const, profile: { u: "Misafir" } };
    const bulut = { ...bosKayit(), xp: 30, done: { b: 1 }, profile: { u: "Mustafa" }, last: { lv: 1, k: 2 } };
    const s = kayitBirlestir(yerel, bulut);
    expect(s.done).toEqual({ a: 1, b: 1 });
    expect(s.xp).toBe(50);
    expect(s.profile).toEqual({ u: "Mustafa" });
    expect(s.last).toEqual({ lv: 1, k: 2 });
    expect(s.guest).toBe(1);
  });

  it("bulut boşsa yerel kayıt olduğu gibi kalır", () => {
    const yerel = { ...bosKayit(), xp: 5, done: { a: 1 } };
    expect(kayitBirlestir(yerel, null)).toBe(yerel);
  });

  it("seri: daha yeni olan, aynı günse uzun olan; seviye testi en yüksek olan", () => {
    const a = { ...bosKayit(), streak: { n: 9, last: "2026-12-01" }, placementLevel: 3 };
    const b = { ...bosKayit(), streak: { n: 2, last: "2026-12-10" }, placementLevel: 1 };
    expect(kayitBirlestir(a, b).streak).toEqual({ n: 2, last: "2026-12-10" });
    expect(kayitBirlestir(a, b).placementLevel).toBe(3);
    const c = { ...bosKayit(), streak: { n: 5, last: "2026-12-10" } };
    expect(kayitBirlestir(b, c).streak).toEqual({ n: 5, last: "2026-12-10" });
  });

  it("bulut belgesi yalnız izinli alanları taşır, xp tam sayı olur", () => {
    const k = { ...bosKayit(), xp: 12.6, done: { a: 1 }, mode: undefined, bilinmeyen: 1 } as never;
    const d = bulutBelgesi(k);
    expect(d).toEqual({ xp: 13, done: { a: 1 }, lang: "en" });
    expect(BULUT_ALANLARI).toContain("profile");
  });
});

describe("birlesecekYerel", () => {
  const yerel = { xp: 500, lang: "en", done: {} };
  it("misafir kaydı (sahipsiz) hesaba taşınır", () => {
    expect(birlesecekYerel(yerel, null, "u1")).toBe(yerel);
  });
  it("aynı hesabın kaydı birleşir", () => {
    expect(birlesecekYerel(yerel, "u1", "u1")).toBe(yerel);
  });
  it("başka hesabın kaydı yeni hesaba karışmaz", () => {
    expect(birlesecekYerel(yerel, "u1", "u2")).toBeNull();
  });
});

describe("dil başına ilerleme (kursDegistir)", () => {
  const en: Kayit = {
    ...bosKayit(),
    xp: 50,
    seeded: 1,
    done: { "0|A|I am happy": 1 },
    last: { lv: 0, k: 3 },
    placementLevel: 2,
  };

  it("dil değişince öbür dilin ilerlemesi saklanır, geri dönünce aynen gelir; XP ve ayarlar ortak", () => {
    const es = kursDegistir(en, "es");
    expect(es).toMatchObject({ lang: "es", done: {}, xp: 50, seeded: 1 });
    expect(es.last).toBeUndefined();
    expect(es.placementLevel).toBeUndefined();
    expect(es.kurslar).toEqual({ en: { done: { "0|A|I am happy": 1 }, last: { lv: 0, k: 3 }, placementLevel: 2 } });
    const geri = kursDegistir({ ...es, done: { "0|F|Soy estudiante": 1 } }, "en");
    expect(geri).toMatchObject({ lang: "en", done: en.done, last: en.last, placementLevel: 2 });
    expect(geri.kurslar).toEqual({ es: { done: { "0|F|Soy estudiante": 1 } } });
    expect(kursDegistir(geri, "en")).toBe(geri);
  });

  it("boş kurs saklanmaz", () => {
    const k = kursDegistir(kursDegistir(bosKayit(), "es"), "fr");
    expect(k.kurslar).toBeUndefined();
  });

  it("birleştirme: farklı dillerdeki cihaz ve hesap ilerlemesi kaybolmaz", () => {
    // Cihaz İspanyolca'da ilerlemiş, hesap İngilizce'de.
    const yerel = { ...kursDegistir(en, "es"), done: { "0|F|Soy estudiante": 1 } } as Kayit;
    const bulut: Kayit = { ...bosKayit(), xp: 80, done: { "0|A|I am sad": 1 }, placementLevel: 3 };
    const s = kayitBirlestir(yerel, bulut);
    expect(s.lang).toBe("es");
    expect(s.done).toEqual({ "0|F|Soy estudiante": 1 });
    expect(s.xp).toBe(80);
    expect(s.kurslar?.en?.done).toEqual({ "0|A|I am happy": 1, "0|A|I am sad": 1 });
    expect(s.kurslar?.en?.placementLevel).toBe(3);
    expect(bulutBelgesi(s).kurslar).toEqual(s.kurslar);
  });

  it("birleştirme: yeni cihazda (ilerleme yok) hesabın dili etkin olur", () => {
    const bulut = { ...kursDegistir(en, "es"), done: { "0|F|Soy estudiante": 1 } } as Kayit;
    const s = kayitBirlestir(bosKayit(), bulut);
    expect(s.lang).toBe("es");
    expect(s.done).toEqual({ "0|F|Soy estudiante": 1 });
    expect(s.kurslar?.en?.done).toEqual(en.done);
  });

  it("bozuk kurs kaydı süzülür", () => {
    const k = kayitCoz({ xp: 1, done: {}, kurslar: { es: { done: { a: 1 }, x: 5 }, "bozuk dil": {}, fr: "x" } });
    expect(k?.kurslar).toEqual({ es: { done: { a: 1 } } });
    expect(kayitCoz({ xp: 1, done: {}, kurslar: 5 })?.kurslar).toBeUndefined();
  });
});

describe("oncedenCalisti (girişte karşılama/test yeniden gösterilmez)", () => {
  it("boş kayıt yeni öğrencidir", () => {
    expect(oncedenCalisti({ xp: 0, lang: "en", done: {} } as Kayit)).toBe(false);
  });
  it("yalnız seviye testi yapmış, profil doldurmamış öğrenci de eski öğrencidir", () => {
    expect(oncedenCalisti({ xp: 0, lang: "en", done: {}, placementLevel: 2 } as Kayit)).toBe(true);
    expect(oncedenCalisti({ xp: 0, lang: "en", done: {}, placementLevel: 0 } as Kayit)).toBe(true);
    expect(oncedenCalisti({ xp: 30, lang: "en", done: {} } as Kayit)).toBe(true);
    expect(oncedenCalisti({ xp: 0, lang: "en", done: { a: 1 } } as unknown as Kayit)).toBe(true);
  });
});
