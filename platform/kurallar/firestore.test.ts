import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { bulutBelgesi, kayitBirlestir, bosKayit, type Kayit } from "../src/lib/uygulama/kayit";
import {
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  serverTimestamp,
  setLogLevel,
  Timestamp,
  updateDoc,
} from "firebase/firestore";

let ortam: RulesTestEnvironment;

beforeAll(async () => {
  setLogLevel("error");
  ortam = await initializeTestEnvironment({
    projectId: "demo-pollangu",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(() => ortam?.cleanup());
beforeEach(async () => {
  await ortam.clearFirestore();
  await ortam.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), "users/ayse"), { xp: 10, done: {} });
  });
});

const db = (uid?: string) => (uid ? ortam.authenticatedContext(uid) : ortam.unauthenticatedContext()).firestore();

describe("users/{uid}", () => {
  it("sahibi okur, yazar ve siler", async () => {
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse")));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse"), { xp: 20, done: { a: 1 } }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse")));
  });

  it("sahibi kendi belgesini ilk kez oluşturabilir", async () => {
    await assertSucceeds(setDoc(doc(db("mehmet"), "users/mehmet"), { xp: 0, done: {} }));
  });

  it("başka kullanıcı okuyamaz ve yazamaz", async () => {
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse"), { xp: 9999 }));
    await assertFails(deleteDoc(doc(db("mehmet"), "users/ayse")));
  });

  it("girişsiz kullanıcı hiçbir şey yapamaz", async () => {
    await assertFails(getDoc(doc(db(), "users/ayse")));
    await assertFails(setDoc(doc(db(), "users/ayse"), { xp: 1 }));
  });

  it("kullanıcı listesi kimseye açık değil", async () => {
    await assertFails(getDocs(collection(db("ayse"), "users")));
  });
});

describe("users/{uid} alan doğrulaması", () => {
  const yaz = (veri: Record<string, unknown>) => setDoc(doc(db("ayse"), "users/ayse"), veri);
  // Eski sitenin (js/app.js) yazdığı tam bir belge.
  const tam = {
    xp: 120,
    done: { "0|Başlangıç|I am happy": 1, "I can swim": 1 },
    lang: "en",
    native: "tr",
    streak: { n: 3, last: "2026-12-10" },
    profile: { u: "Ayşe", a: "25", j: "Öğretmen" },
    mode: "writing",
    last: { lv: 1, k: 12 },
    placementLevel: 2,
    placementScore: 7,
    placementAt: "2026-12-10T20:00:00.000Z",
    guest: 1,
    seeded: 1,
    auto: false,
  };

  it("eski sitenin ve platformun yazdığı belgeler geçer", async () => {
    await assertSucceeds(yaz(tam));
    await assertSucceeds(yaz({ xp: 0, done: {} }));
    await assertSucceeds(yaz({ ...tam, guest: true, seeded: true, auto: true }));
    await assertSucceeds(setDoc(doc(db("yeni"), "users/yeni"), { xp: 0, lang: "en", done: {} }));
  });

  it("XP tam sayı, eksi olmayan ve sınır içinde olmalı", async () => {
    await assertFails(yaz({ ...tam, xp: -10 }));
    await assertFails(yaz({ ...tam, xp: 1.5 }));
    await assertFails(yaz({ ...tam, xp: "9999" }));
    await assertFails(yaz({ ...tam, xp: 99_999_999 }));
    await assertFails(yaz({ done: {} }));
  });

  it("seri dondurmanın günü (streak.d) yazılabilir", async () => {
    await assertSucceeds(yaz({ ...tam, streak: { n: 6, last: "2026-12-10", d: "2026-12-09" } }));
  });

  it("bilinmeyen alan ve bozuk türler reddedilir", async () => {
    await assertFails(yaz({ ...tam, rol: "admin" }));
    await assertFails(yaz({ ...tam, done: [] }));
    await assertFails(yaz({ ...tam, mode: "hile" }));
    await assertFails(yaz({ ...tam, placementLevel: 9 }));
    await assertFails(yaz({ ...tam, streak: { n: -1, last: "2026-12-10" } }));
    await assertFails(yaz({ ...tam, streak: { n: 3, last: "2026-12-10", x: 1 } }));
    await assertFails(yaz({ ...tam, streak: { n: 3, last: "2026-12-10", d: "2026-12-09-uzun-metin" } }));
    await assertFails(yaz({ ...tam, last: { lv: 1, k: 2, x: 1 } }));
    await assertFails(yaz({ ...tam, profile: { u: "x".repeat(41) } }));
    await assertFails(yaz({ ...tam, guest: "evet" }));
  });

  it("çok büyük done listesi reddedilir", async () => {
    const done: Record<string, number> = {};
    for (let i = 0; i < 5001; i++) done["k" + i] = 1;
    await assertFails(yaz({ ...tam, done }));
  });
});

describe("platformun bulut eşitlemesi", () => {
  it("birleştirilmiş kayıttan üretilen belge kurala uyar", async () => {
    const yerel: Kayit = {
      ...bosKayit(),
      xp: 120.4,
      done: { "0|A|I am happy": 1 },
      guest: 1,
      seeded: 1,
      profile: { u: "Mustafa", a: "30" },
      last: { lv: 0, k: 3 },
      mode: "writing",
      auto: false,
      streak: { n: 3, last: "2026-12-11" },
      placementLevel: 2,
      placementScore: 80,
      placementAt: "2026-12-11T00:00:00.000Z",
    };
    const bulut: Kayit = { ...bosKayit(), xp: 40, done: { "1|B|I was here": 1 } };
    const belge = bulutBelgesi({ ...kayitBirlestir(yerel, bulut), bilinmeyen: "x" } as Kayit);
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse"), belge));
  });

  it("öbür dillerin ilerlemesi (kurslar) yazılır; harita olmayan ya da 8'den fazla dil reddedilir", async () => {
    const yerel: Kayit = {
      ...bosKayit(),
      lang: "es",
      xp: 30,
      done: { "0|Flower 01 | Kendini tanıt: ser / estar|Soy estudiante": 1 },
      kurslar: { en: { done: { "0|A|I am happy": 1 }, last: { lv: 0, k: 2 }, placementLevel: 1 } },
    };
    const belge = bulutBelgesi(kayitBirlestir(yerel, { ...bosKayit(), xp: 10, done: { "1|B|I was here": 1 } }));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse"), belge));
    const yaz = (kurslar: unknown) => setDoc(doc(db("ayse"), "users/ayse"), { xp: 1, done: {}, kurslar });
    await assertFails(yaz("es"));
    await assertFails(yaz(Object.fromEntries(["a", "b", "c", "d", "e", "f", "g", "h", "i"].map((d) => [d, {}]))));
  });

  it("Ormana gir yapılan kurslar (orman) yazılır; liste değilse ya da 16'dan uzunsa reddedilir", async () => {
    await assertSucceeds(
      setDoc(doc(db("ayse"), "users/ayse"), bulutBelgesi({ ...bosKayit(), orman: ["tr-en", "en-tr"] })),
    );
    const yaz = (orman: unknown) => setDoc(doc(db("ayse"), "users/ayse"), { xp: 1, done: {}, orman });
    await assertFails(yaz("tr-en"));
    await assertFails(yaz(Array.from({ length: 17 }, (_, i) => `tr-${i}`)));
  });

  it("çiçek beceri puanları (puan) yazılır; harita değilse reddedilir", async () => {
    const belge = bulutBelgesi({
      ...bosKayit(),
      puan: { "0|A|I am": "22222222.22222222.22221111.22220000!" },
    });
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse"), belge));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse"), { xp: 1, done: {}, puan: "x" }));
  });
});

describe("diğer koleksiyonlar", () => {
  it("girişli kullanıcı için bile kapalı", async () => {
    await assertFails(getDoc(doc(db("ayse"), "icerik/tr-en")));
    await assertFails(setDoc(doc(db("ayse"), "icerik/tr-en"), { x: 1 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/gizli/x"), { x: 1 }));
  });
});

describe("users/{uid}/istat/gunluk (beceri istatistiği)", () => {
  const istat = { g: { "20433": { x: 15, b: { "0w": [1, 2, 0, 1, 0, 40] } } } };

  it("sahibi yazar ve okur", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/istat/gunluk"), istat));
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse/istat/gunluk")));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse/istat/gunluk")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse/istat/gunluk"), istat));
    await assertFails(getDoc(doc(db(), "users/ayse/istat/gunluk")));
  });

  it("başka belge adı, bilinmeyen alan ve 120 günden fazlası reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/istat/baska"), istat));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/istat/gunluk"), { ...istat, xp: 1 }));
    const g: Record<string, unknown> = {};
    for (let i = 0; i < 121; i++) g[String(20000 + i)] = {};
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/istat/gunluk"), { g }));
  });
});

describe("users/{uid}/kelime/bahce (Kelime Bahçem)", () => {
  const bahce = { k: { know: { i: 20433, c: { "0-0": 20433 }, f: 1, r: { k: 1, s: 20434, d: 1, y: 0 } } } };

  it("sahibi yazar, okur ve siler", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/kelime/bahce"), bahce));
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse/kelime/bahce")));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse/kelime/bahce")));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/kelime/bahce"), bahce));
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse/kelime/bahce")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse/kelime/bahce"), bahce));
    await assertFails(deleteDoc(doc(db("mehmet"), "users/ayse/kelime/bahce")));
    await assertFails(getDoc(doc(db(), "users/ayse/kelime/bahce")));
    await assertFails(getDocs(collection(db("mehmet"), "users/ayse/kelime")));
  });

  it("başka belge adı, bilinmeyen alan, harita olmayan k ve 5000'den fazla kelime reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/kelime/baska"), bahce));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/kelime/bahce"), { ...bahce, xp: 1 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/kelime/bahce"), { k: "know" }));
    const k: Record<string, unknown> = {};
    for (let i = 0; i < 5001; i++) k[`w${i}`] = { i: 1, c: {} };
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/kelime/bahce"), { k }));
  });

  it("ana ilerleme belgesine kelime alanı eklenemez (kural gevşemedi)", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse"), { xp: 1, done: {}, kelime: bahce.k }));
  });
});

describe("users/{uid}/rozet/kayit (rozetler)", () => {
  const kayit = { k: { ilk_isik: "2026-12-16", "seri@1": "2026-12-16" }, y: { "20438": 8 }, s: 20438, w: "2026-W51" };

  it("sahibi yazar, okur ve siler", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), kayit));
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse/rozet/kayit")));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {} }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse/rozet/kayit")));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), kayit));
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse/rozet/kayit")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse/rozet/kayit"), kayit));
    await assertFails(getDoc(doc(db(), "users/ayse/rozet/kayit")));
  });

  it("başka belge adı, bilinmeyen alan, yanlış türler ve sınır aşımı reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/baska"), kayit));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { ...kayit, xp: 1 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { y: {} }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: "x" }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, s: -1 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, w: "çok-uzun-bir-hafta" }));
    const y: Record<string, number> = {};
    for (let i = 0; i < 71; i++) y[String(20000 + i)] = 8;
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, y }));
    const k: Record<string, string> = {};
    for (let i = 0; i < 2001; i++) k[`r${i}`] = "2026-12-16";
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k }));
  });

  it("Bahçe sözü (z) ve görev işareti (g) yazılır", async () => {
    await assertSucceeds(
      setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { ...kayit, z: { n: 14, b: 20442 }, g: { d: 20442, a: 15 } }),
    );
    for (const n of [7, 30])
      await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, z: { n, b: 20442 } }));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, g: { d: 20442, a: 0 } }));
  });

  it("bozuk söz ve görev işareti reddedilir", async () => {
    const yaz = (veri: Record<string, unknown>) =>
      setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, ...veri });
    await assertFails(yaz({ z: { n: 10, b: 20442 } }));
    await assertFails(yaz({ z: { n: 7 } }));
    await assertFails(yaz({ z: { n: 7, b: "20442" } }));
    await assertFails(yaz({ z: { n: 7, b: 5 } }));
    await assertFails(yaz({ z: { n: 7, b: 20442, x: 1 } }));
    await assertFails(yaz({ z: 7 }));
    await assertFails(yaz({ g: { d: 20442, a: 16 } }));
    await assertFails(yaz({ g: { d: 20442, a: -1 } }));
    await assertFails(yaz({ g: { d: 20442, a: 1.5 } }));
    await assertFails(yaz({ g: { d: 20442 } }));
    await assertFails(yaz({ g: { d: 20442, a: 3, xp: 10 } }));
  });

  it("anı mührü (a) yazılır; harita değilse ya da 100'ü aşarsa reddedilir", async () => {
    const yaz = (veri: Record<string, unknown>) =>
      setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, ...veri });
    await assertSucceeds(
      yaz({
        a: {
          "r:ilk_isik": "2026-12-20|en|I like apples.",
          "c:en:0|1. Sevdiklerim|I like": "2026-12-20|en|I like apples.",
        },
      }),
    );
    const a: Record<string, string> = {};
    for (let i = 0; i < 100; i++) a[`r:x${i}`] = "2026-12-20|en|Hi.";
    await assertSucceeds(yaz({ a }));
    await assertFails(yaz({ a: { ...a, "r:fazla": "2026-12-20|en|Hi." } }));
    await assertFails(yaz({ a: "2026-12-20|en|Hi." }));
  });

  it("harcanan güneş (h) yazılır; bozuk sayaç reddedilir", async () => {
    const yaz = (veri: Record<string, unknown>) =>
      setDoc(doc(db("ayse"), "users/ayse/rozet/kayit"), { k: {}, ...veri });
    await assertSucceeds(yaz({ h: { s: 50, c: 20807 } }));
    await assertSucceeds(yaz({ h: { s: 0 } }));
    await assertFails(yaz({ h: { s: -50 } }));
    await assertFails(yaz({ h: { s: 1.5 } }));
    await assertFails(yaz({ h: { s: "50" } }));
    await assertFails(yaz({ h: { c: 20807 } }));
    await assertFails(yaz({ h: { s: 50, c: 5 } }));
    await assertFails(yaz({ h: { s: 50, c: 20807, xp: 1 } }));
    await assertFails(yaz({ h: 50 }));
  });
});

describe("users/{uid}/sinav/yds (YDS Bahçesi ilerlemesi)", () => {
  const yds = {
    p: { "0|Flower 01 | Sebep ve sonuç|This decline is largely due to": "22000000........" },
    d: { "0|Flower 01 | Sebep ve sonuç|This decline is largely due to rising costs": 20438 },
    b: { "1": 20438 },
    c: { "1": "E1", "2": "B0" },
    t: "2026-12-18",
    z: { f001: { g: 20438, d: 0, k: "s" }, "w-carry-out": { g: 20438, d: 2, k: "m" } },
  };

  it("sahibi yazar, okur ve siler", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), yds));
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse/sinav/yds")));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { c: {} }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse/sinav/yds")));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), yds));
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse/sinav/yds")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse/sinav/yds"), yds));
    await assertFails(getDoc(doc(db(), "users/ayse/sinav/yds")));
  });

  it("başka belge adı, bilinmeyen alan (xp), yanlış tür ve sınır aşımı reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/ielts"), yds));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { ...yds, xp: 10 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { c: "x" }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { t: "çok-uzun-bir-tarih" }));
    const c: Record<string, string> = {};
    for (let i = 0; i < 1001; i++) c[String(i)] = "A1";
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { c }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { z: "x" }));
    const z: Record<string, unknown> = {};
    for (let i = 0; i < 501; i++) z[`w-${i}`] = { g: 1, d: 0, k: "m" };
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { z }));
  });
});

describe("users/{uid}/sinav/toefl (TOEFL Bahçesi ilerlemesi)", () => {
  const yol = "users/ayse/sinav/toefl";
  const toefl = {
    p: { "0|Parça 1|This process is known as": "22222222........" },
    d: { "0|Parça 1|This process is known as swarming.": 20444 },
    b: { "1": 20444 },
    t: "2026-12-22",
    z: { "t-f01": { g: 20444, d: 0, k: "o" } },
    g: { "1": { o: "BCA-D", l: "AB", k: 20444, y: 20444, s: "101110111", r: "1111011111", t: 20444, w: [3.5, 4] } },
  };

  it("sahibi yazar, okur ve siler; YDS belgesi ayrı kalır", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), yol), toefl));
    await assertSucceeds(getDoc(doc(db("ayse"), yol)));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { c: {} }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), yol)));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), yol), toefl));
    await assertFails(getDoc(doc(db("mehmet"), yol)));
    await assertFails(setDoc(doc(db("mehmet"), yol), toefl));
    await assertFails(getDoc(doc(db(), yol)));
  });

  it("bilinmeyen alan, YDS'nin c alanı, yanlış tür ve sınır aşımı reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), yol), { ...toefl, xp: 10 }));
    await assertFails(setDoc(doc(db("ayse"), yol), { c: { "1": "A1" } }));
    await assertFails(setDoc(doc(db("ayse"), yol), { g: "x" }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/yds"), { g: {} }));
    const g: Record<string, unknown> = {};
    for (let i = 1; i <= 31; i++) g[String(i)] = { t: 1 };
    await assertFails(setDoc(doc(db("ayse"), yol), { g }));
    const d: Record<string, number> = {};
    for (let i = 0; i < 501; i++) d[`k${i}`] = 1;
    await assertFails(setDoc(doc(db("ayse"), yol), { d }));
  });
});

describe("users/{uid}/sinav/ielts (IELTS Bahçesi ilerlemesi)", () => {
  const yol = "users/ayse/sinav/ielts";
  const ielts = {
    p: { "0|Sahne 1|It is within walking distance of ...": "22222222........" },
    d: { "0|Sahne 1|It is within walking distance of the station.": 20444 },
    b: { "1": 20444 },
    t: "2027-01-01",
    z: { "i-f01": { g: 20444, d: 0, k: "o" } },
    g: { "1": { o: "110101", l: "111-01", k: 20444, y: 20444, s: "101110111", r: "11110", t: 20444, w: [5.5, 6] } },
    h: 6.5,
    e: "2027-05-20",
    i: 1,
  };

  it("sahibi yazar, okur ve siler; TOEFL belgesi ayrı kalır", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), yol), ielts));
    await assertSucceeds(getDoc(doc(db("ayse"), yol)));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/sinav/toefl"), { h: 6 }));
    await assertSucceeds(deleteDoc(doc(db("ayse"), yol)));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), yol), ielts));
    await assertFails(getDoc(doc(db("mehmet"), yol)));
    await assertFails(setDoc(doc(db("mehmet"), yol), ielts));
    await assertFails(getDoc(doc(db(), yol)));
  });

  it("bilinmeyen alan, yanlış hedef band, uzun tarih ve sınır aşımı reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), yol), { ...ielts, xp: 10 }));
    await assertFails(setDoc(doc(db("ayse"), yol), { h: 10 }));
    await assertFails(setDoc(doc(db("ayse"), yol), { i: 2 }));
    await assertFails(setDoc(doc(db("ayse"), yol), { e: "2027-05-20T10:00" }));
    const g: Record<string, unknown> = {};
    for (let i = 1; i <= 31; i++) g[String(i)] = { t: 1 };
    await assertFails(setDoc(doc(db("ayse"), yol), { g }));
  });

  it("Academic: academic alanı GT alanlarıyla aynı biçimde, tur gt/academic", async () => {
    const academic = {
      p: { "0|Dosya 1|This can be attributed to ...": "22222222........" },
      b: { "1": 20444 },
      t: "2027-01-02",
      z: { "ia-f01": { g: 20444, d: 0, k: "s" } },
      g: { "1": { o: "1101011", l: "110101", k: 20444, y: 20444, s: "101110111", r: "10110", t: 20444 } },
    };
    await assertSucceeds(setDoc(doc(db("ayse"), yol), { ...ielts, academic, tur: "academic" }));
    await assertSucceeds(setDoc(doc(db("ayse"), yol), { tur: "gt" }));
    await assertFails(setDoc(doc(db("ayse"), yol), { tur: "toefl" }));
    await assertFails(setDoc(doc(db("ayse"), yol), { academic: { ...academic, h: 6 } }));
    await assertFails(setDoc(doc(db("ayse"), yol), { academic: "x" }));
    await assertFails(setDoc(doc(db("ayse"), yol), { academic: { t: "çok-uzun-bir-tarih" } }));
    const g: Record<string, unknown> = {};
    for (let i = 1; i <= 31; i++) g[String(i)] = { t: 1 };
    await assertFails(setDoc(doc(db("ayse"), yol), { academic: { g } }));
  });
});

describe("users/{uid}/lig/ayar (avatar ve sıralama görünürlüğü)", () => {
  it("sahibi yazar, okur ve siler", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { a: "doktor", g: false }));
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { g: true }));
    await assertSucceeds(getDoc(doc(db("ayse"), "users/ayse/lig/ayar")));
    await assertSucceeds(deleteDoc(doc(db("ayse"), "users/ayse/lig/ayar")));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { a: "asci" }));
    await assertFails(getDoc(doc(db("mehmet"), "users/ayse/lig/ayar")));
    await assertFails(setDoc(doc(db("mehmet"), "users/ayse/lig/ayar"), { a: "asci" }));
    await assertFails(getDoc(doc(db(), "users/ayse/lig/ayar")));
    await assertFails(getDocs(collection(db("mehmet"), "users/ayse/lig")));
  });

  it("başka belge, bilinmeyen alan, uzun avatar adı ve metin g reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/lig/baska"), { a: "asci" }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { a: "asci", xp: 999 }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { a: "x".repeat(25) }));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/lig/ayar"), { g: "evet" }));
  });
});

describe("users/{uid}/bildirim (web push abonelikleri)", () => {
  const ayar = (uid = "ayse") => `users/${uid}/bildirim/ayar`;
  const cihaz = (t = "fcm-belirteci") => ({ t, z: 1765900000000 });

  it("sahibi abone olur, cihaz ekler/çıkarır, okur ve siler", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), ayar()), { c: { telefon: cihaz() } }));
    await assertSucceeds(setDoc(doc(db("ayse"), ayar()), { c: { bilgisayar: cihaz("b") } }, { merge: true }));
    await assertSucceeds(updateDoc(doc(db("ayse"), ayar()), { "c.telefon": deleteField() }));
    await assertSucceeds(getDoc(doc(db("ayse"), ayar())));
    await assertSucceeds(deleteDoc(doc(db("ayse"), ayar())));
  });

  it("başkası ve girişsiz kullanıcı okuyamaz, yazamaz, silemez", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), ayar()), { c: { telefon: cihaz() } }));
    await assertFails(getDoc(doc(db("mehmet"), ayar())));
    await assertFails(setDoc(doc(db("mehmet"), ayar()), { c: { x: cihaz() } }));
    await assertFails(deleteDoc(doc(db("mehmet"), ayar())));
    await assertFails(getDoc(doc(db(), ayar())));
    await assertFails(setDoc(doc(db(), ayar()), { c: {} }));
  });

  it("başka belge adı, bilinmeyen alan, harita olmayan c ve 10'dan fazla cihaz reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/bildirim/baska"), { c: {} }));
    await assertFails(setDoc(doc(db("ayse"), ayar()), { c: {}, x: 1 }));
    await assertFails(setDoc(doc(db("ayse"), ayar()), { c: "belirtec" }));
    const on = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`c${i}`, cihaz()]));
    await assertSucceeds(setDoc(doc(db("ayse"), ayar()), { c: on }));
    await assertFails(setDoc(doc(db("ayse"), ayar()), { c: { ...on, c10: cihaz() } }));
  });

  it("gönderim durumunu (durum) yalnız sunucu yazar; sahibi okur, başkası okuyamaz", async () => {
    const durum = "users/ayse/bildirim/durum";
    await ortam.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), durum), { h: "2026-12-16" });
    });
    await assertSucceeds(getDoc(doc(db("ayse"), durum)));
    await assertFails(getDoc(doc(db("mehmet"), durum)));
    await assertFails(setDoc(doc(db("ayse"), durum), { h: "2026-12-17" }));
    await assertFails(deleteDoc(doc(db("ayse"), durum)));
  });

  it("aboneler istemciden listelenemez", async () => {
    await assertFails(getDocs(collection(db("ayse"), "users/mehmet/bildirim")));
  });
});

describe("users/{uid}/izin/eposta (duyuru e-postası onayı)", () => {
  const izin = (uid = "ayse") => `users/${uid}/izin/eposta`;
  const zaman = () => serverTimestamp();

  it("sahibi onay verir, geri alır, yeniden verir ve okur; zamanlar sunucu zamanı", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman() }, { merge: true }));
    await assertSucceeds(setDoc(doc(db("ayse"), izin()), { o: false, g: zaman() }, { merge: true }));
    await assertSucceeds(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman() }, { merge: true }));
    await assertSucceeds(getDoc(doc(db("ayse"), izin())));
    // İlk karar "Hayır" olabilir (uygulama içi soru): belge ret kaydıyla açılır.
    await assertSucceeds(setDoc(doc(db("mehmet"), izin("mehmet")), { o: false, g: zaman() }, { merge: true }));
  });

  it("istemcinin uydurduğu zaman ve öbür zamanı değiştirmek reddedilir", async () => {
    await assertFails(setDoc(doc(db("ayse"), izin()), { o: true, a: Timestamp.fromMillis(1) }));
    await assertFails(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman(), g: zaman() }));
    await assertSucceeds(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman() }));
    await assertFails(
      setDoc(doc(db("ayse"), izin()), { o: false, g: zaman(), a: Timestamp.fromMillis(1) }, { merge: true }),
    );
    await assertFails(setDoc(doc(db("ayse"), izin()), { o: "evet", a: zaman() }));
    await assertFails(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman(), x: 1 }, { merge: true }));
  });

  it("başkası okuyamaz/yazamaz, silinemez, başka belge adı ve listeleme yok", async () => {
    await assertSucceeds(setDoc(doc(db("ayse"), izin()), { o: true, a: zaman() }));
    await assertFails(getDoc(doc(db("mehmet"), izin())));
    await assertFails(setDoc(doc(db("mehmet"), izin()), { o: false, g: zaman() }));
    await assertFails(getDoc(doc(db(), izin())));
    await assertFails(deleteDoc(doc(db("ayse"), izin())));
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/izin/baska"), { o: true, a: zaman() }));
    await assertFails(getDocs(collection(db("ayse"), "users/mehmet/izin")));
  });
});

describe("tanımsız alt koleksiyonlar", () => {
  it("users/{uid} altında başka alt koleksiyon açılamaz", async () => {
    await assertFails(setDoc(doc(db("ayse"), "users/ayse/baska/x"), { a: 1 }));
  });
});

describe("yönetici koleksiyonları", () => {
  it("istemciden hiç kimseye açık değil (yalnızca sunucu)", async () => {
    for (const yol of ["adminNotlar/ayse", "adminSegmentler/s1", "adminKampanyalar/k1", "adminKayit/x"]) {
      await assertFails(getDoc(doc(db("ayse"), yol)));
      await assertFails(setDoc(doc(db("ayse"), yol), { x: 1 }));
    }
    await assertFails(getDocs(collection(db("ayse"), "adminKayit")));
  });
});
