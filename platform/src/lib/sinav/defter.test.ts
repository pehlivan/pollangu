import { describe, expect, it } from "vitest";
import defterHam from "../../../icerik/yds/defter.json";
import yaprakHam from "../../../icerik/yds/defter-yapraklar.json";
import flowerlar from "../../../icerik/yds/flowers.json";
import sorular from "../../../icerik/yds/soru-turu.json";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import {
  anaGirdi,
  defterAra,
  defterDogrula,
  defterYukle,
  otomatikZorluklar,
  toplananlar,
  turEtiketi,
  sayiEki,
  ydsBasladiMi,
  zorlandiklarim,
  zorlukCevap,
  zorlukCikar,
  zorlukDoldur,
  zorlukYeniHata,
  zorlukta,
  olgunluk,
  olgunluklar,
  tekrarSayisi,
} from "./defter";
import { sinavBirlestir, sinavCoz, ZORLUK_AZAMI, type SinavIlerlemesi } from "./ilerleme";
import { ydsDogrula } from "./yds";

const v = ydsDogrula(flowerlar, sorular);
const d = defterDogrula(defterHam);
const anahtar = (no: number) => cicekAnahtari(0, v.flowerlar[no - 1]!);
const ogrenBitti = (...no: number[]): SinavIlerlemesi["p"] =>
  Object.fromEntries(no.map((n) => [anahtar(n), "22222222.00000000.00000000."]));
const turCevaplari = (no: number, dogru: boolean) =>
  Object.fromEntries(v.sorular.filter((q) => q.flower === no).map((q) => [q.id, `${q.dogru}${dogru ? 1 : 0}`]));

describe("Petek Defteri verisi", () => {
  it("138 girdi, id'ler tekil; her Flower'ın bir ana girdisi var, her girdinin Flower'ı var", async () => {
    const y = await defterYukle();
    expect(y.girdiler.length).toBe(defterHam.girdiler.length + yaprakHam.girdiler.length);
    for (const g of y.girdiler) expect(g.tr ?? g.aciklama).toBeTruthy();
    expect(new Set(y.girdiler.map((g) => g.id)).size).toBe(y.girdiler.length);
    for (let no = 1; no <= 90; no++) expect(anaGirdi(y, no)?.id).toBe(`f${String(no).padStart(3, "0")}`);
    for (const g of y.girdiler) expect(g.flower).toBeLessThanOrEqual(90);
  });

  it("büyümeye açık: bozuk girdi atlanır, aynı id tek kalır, bilinmeyen tür 'Diğer'", () => {
    const ham = structuredClone(defterHam) as { girdiler: unknown[] };
    ham.girdiler.push(
      { id: "x" },
      { ...defterHam.girdiler[0], tr: "kopya" },
      {
        id: "w-yeni",
        tur: "deyim",
        en: "a piece of cake",
        tr: "çocuk oyuncağı",
        flower: 2,
        kaynak: "soru-turu",
      },
    );
    const y = defterDogrula(ham);
    expect(y.girdiler.length).toBe(defterHam.girdiler.length + 1);
    expect(y.girdiler[0]!.tr).toBe(defterHam.girdiler[0]!.tr);
    expect(turEtiketi(y, "deyim")).toBe("Diğer");
    expect(turEtiketi(y, "phrasal")).toBe("Phrasal verb");
  });
});

describe("Yaprak girdileri (kelime ve öbekler)", () => {
  const dy = defterDogrula(defterHam, yaprakHam);
  const yapraklar = dy.girdiler.filter((g) => g.kaynak === "yaprak");

  it("hepsi geçerli; Türkçesi, sözcük türü ve geçtiği yaprak cümlesi var; kalıp girdileriyle aynı İngilizce yok", () => {
    expect(yapraklar).toHaveLength(yaprakHam.girdiler.length);
    const ana = new Set(defterHam.girdiler.map((g) => g.en.toLowerCase()));
    const en = new Set<string>();
    for (const g of yapraklar) {
      expect(["kelime", "obek"]).toContain(g.tur);
      expect(g.tr).toBeTruthy();
      expect(ana.has(g.en.toLowerCase())).toBe(false);
      expect(en.has(g.en.toLowerCase())).toBe(false);
      en.add(g.en.toLowerCase());
      const f = v.flowerlar[g.flower - 1]!;
      expect(f.yapraklar.some((y) => y.tam === g.ornek && y.turkce === g.ornek_tr)).toBe(true);
    }
    expect(turEtiketi(dy, "obek")).toBe("Kelime öbeği");
  });

  it("Flower içinde ana girdi önce; Öğren bitince toplanır; Soru Turu yanlışı onları listeye sokmaz", () => {
    const f1 = dy.girdiler.filter((g) => g.flower === 1);
    expect(f1[0]!.id).toBe("f001");
    const s: SinavIlerlemesi = { p: ogrenBitti(1), c: turCevaplari(1, false) };
    const t = toplananlar(s, v, dy);
    expect(t.filter((g) => g.kaynak === "yaprak").map((g) => g.en)).toEqual(
      expect.arrayContaining(["strict", "a lack of", "disease"]),
    );
    const zor = zorlandiklarim(s, v, dy, t);
    expect(zor.some((x) => x.girdi.kaynak === "yaprak")).toBe(false);
    expect(zor.length).toBe(dy.girdiler.filter((g) => g.flower === 1 && g.kaynak !== "yaprak").length);
    expect(zorlukta(zorlukYeniHata(s, ["y-strict"], "m", 1), "y-strict")).toBe(true);
  });
});

describe("Toplanan girdiler", () => {
  it("ana girdi Öğren bitince, ek girdiler Soru Turu bitince", () => {
    expect(toplananlar({}, v, d)).toEqual([]);
    const s1: SinavIlerlemesi = { p: ogrenBitti(13) };
    expect(toplananlar(s1, v, d).map((g) => g.id)).toEqual(["f013"]);
    const ek = d.girdiler.filter((g) => g.flower === 13 && g.kaynak === "soru-turu");
    expect(ek.length).toBeGreaterThan(0);
    const s2: SinavIlerlemesi = { ...s1, c: turCevaplari(13, true) };
    expect(
      toplananlar(s2, v, d)
        .map((g) => g.id)
        .sort(),
    ).toEqual(["f013", ...ek.map((g) => g.id)].sort());
  });

  it("arama İngilizce ve Türkçe, büyük/küçük harf duyarsız", () => {
    const hepsi = d.girdiler;
    expect(defterAra(hepsi, "CARRY OUT").some((g) => g.en === "carry out")).toBe(true);
    expect(defterAra(hepsi, "KAYNAKLAN").some((g) => g.id === "f001")).toBe(true);
    expect(defterAra(hepsi, "")).toHaveLength(hepsi.length);
  });

  it("YDS'ye başlamış mı", () => {
    expect(ydsBasladiMi(undefined)).toBe(false);
    expect(ydsBasladiMi({})).toBe(false);
    expect(ydsBasladiMi({ p: ogrenBitti(1) })).toBe(true);
  });
});

describe("Zorlandıklarım", () => {
  it("otomatik: Soru Turu'nda yanlış (s), Oku'da 2. denemede (o)", () => {
    const s: SinavIlerlemesi = {
      p: { ...ogrenBitti(1), [anahtar(2)]: "22222222.22122222.00000000." },
      c: turCevaplari(1, false),
    };
    const o = otomatikZorluklar(s, v, d);
    expect(o.get("f001")).toBe("s");
    expect(o.get("f002")).toBe("o");
    expect(o.has("f003")).toBe(false);
    // Flower 2'nin Öğren'i de bitti sayılır (dinleme yeri dolu): ikisi de listede.
    expect(zorlandiklarim(s, v, d).map((x) => [x.girdi.id, x.neden])).toEqual(
      expect.arrayContaining([
        ["f001", "s"],
        ["f002", "o"],
      ]),
    );
  });

  it("ilk görüldüğünde z'ye yazılır; 2 'Hatırladım' ile çıkar ve eski hata geri getirmez; yeni hata getirir", () => {
    let s: SinavIlerlemesi = { p: ogrenBitti(1), c: turCevaplari(1, false) };
    s = zorlukDoldur(s, v, d, 100);
    expect(s.z?.f001).toEqual({ g: 100, d: 0, k: "s" });
    expect(zorlukDoldur(s, v, d, 101)).toBe(s);
    s = zorlukCevap(s, "f001", true, 101);
    expect(zorlukta(s, "f001")).toBe(true);
    s = zorlukCevap(s, "f001", false, 101);
    expect(s.z?.f001?.d).toBe(0);
    s = zorlukCevap(zorlukCevap(s, "f001", true, 102), "f001", true, 102);
    expect(zorlukta(s, "f001")).toBe(false);
    expect(zorlandiklarim(s, v, d).some((x) => x.girdi.id === "f001")).toBe(false);
    // Aynı eski hata geri getirmez.
    expect(zorlukDoldur(s, v, d, 103).z?.f001?.d).toBe(2);
    // Yeni hata ya da elle işaret getirir.
    expect(zorlukta(zorlukYeniHata(s, ["f001"], "m", 104), "f001")).toBe(true);
  });

  it("'Öğrendim' elle çıkarır; otomatik zorluk da eski hatayla geri gelmez, yeni işaret getirir", () => {
    let s: SinavIlerlemesi = { p: ogrenBitti(1), c: turCevaplari(1, false) };
    expect(zorlandiklarim(s, v, d).some((x) => x.girdi.id === "f001")).toBe(true);
    s = zorlukCikar(s, "f001", "s", 50);
    expect(s.z?.f001).toEqual({ g: 50, d: 2, k: "s" });
    expect(zorlandiklarim(s, v, d).some((x) => x.girdi.id === "f001")).toBe(false);
    expect(zorlukDoldur(s, v, d, 51).z?.f001?.d).toBe(2);
    s = zorlukCikar(zorlukYeniHata(s, ["f001"], "m", 52), "f001", "m", 53);
    expect(zorlukta(s, "f001")).toBe(false);
  });

  it("z kayıtta saklanır ve iki cihaz arasında birleşir (son değişen kalır)", () => {
    const a: SinavIlerlemesi = { z: { f001: { g: 5, d: 2, k: "s" }, f002: { g: 3, d: 0, k: "m" } } };
    const b: SinavIlerlemesi = { z: { f001: { g: 4, d: 0, k: "s" }, f003: { g: 1, d: 1, k: "o" } } };
    expect(sinavBirlestir(a, b).z).toEqual({
      f001: { g: 5, d: 2, k: "s" },
      f002: { g: 3, d: 0, k: "m" },
      f003: { g: 1, d: 1, k: "o" },
    });
    expect(sinavCoz({ z: { f001: { g: 1, d: 0, k: "s" }, bozuk: { g: "x" }, f9: { g: 1, d: 0, k: "q" } } }).z).toEqual({
      f001: { g: 1, d: 0, k: "s" },
    });
  });

  it(`z en fazla ${ZORLUK_AZAMI} kayıt; önce listeden çıkmış en eskiler atılır`, () => {
    const ids = Array.from({ length: ZORLUK_AZAMI + 10 }, (_, i) => `w-${i}`);
    const s = zorlukYeniHata({} as SinavIlerlemesi, ids, "m", 1);
    expect(Object.keys(s.z!)).toHaveLength(ZORLUK_AZAMI);
  });
});

it("sayı eki", () => {
  expect([0, 1, 2, 3, 6, 9, 10, 20, 40, 41, 60, 90, 100, 138, 200].map(sayiEki)).toEqual([
    "0'ı",
    "1'i",
    "2'si",
    "3'ü",
    "6'sı",
    "9'u",
    "10'u",
    "20'si",
    "40'ı",
    "41'i",
    "60'ı",
    "90'ı",
    "100'ü",
    "138'i",
    "200'ü",
  ]);
});

describe("Petek hücresi olgunlaşması", () => {
  const f1 = anaGirdi(d, 1)!;
  const adimlar = (ogren: boolean, oku: boolean, yaz: number): SinavIlerlemesi["p"] => ({
    [anahtar(1)]:
      `${ogren ? "22222222" : "00000000"}.${oku ? "22222222" : "00000000"}.${"2".repeat(yaz).padEnd(8, "0")}.`,
  });

  it("eşikler: 0–1 Ham Bal, 2–4 Olgunlaşan, 5+ Mühürlü; Zorlandıklarım'daki girdi hep Ham Bal", () => {
    expect([0, 1, 2, 4, 5, 7].map((n) => olgunluk(n, false))).toEqual([
      "ham",
      "ham",
      "olgun",
      "olgun",
      "muhur",
      "muhur",
    ]);
    expect(olgunluk(7, true)).toBe("ham");
  });

  it("tekrar sayısı Flower adımlarından: Öğren 1, + Oku 2, + Yaz (3 cümle) 3", () => {
    expect(tekrarSayisi({}, v, f1)).toBe(0);
    expect(tekrarSayisi({ p: adimlar(true, false, 0) }, v, f1)).toBe(1);
    expect(tekrarSayisi({ p: adimlar(true, true, 0) }, v, f1)).toBe(2);
    expect(tekrarSayisi({ p: adimlar(true, true, 2) }, v, f1)).toBe(2);
    expect(tekrarSayisi({ p: adimlar(true, true, 3) }, v, f1)).toBe(3);
  });

  it("Soru Turu bitince +1, hepsi doğruysa +1 daha: Mühürlü", () => {
    const tam: SinavIlerlemesi = { p: adimlar(true, true, 3), b: { 1: 20000 }, c: turCevaplari(1, true) };
    expect(tekrarSayisi(tam, v, f1)).toBe(5);
    const yanlis: SinavIlerlemesi = { ...tam, c: turCevaplari(1, false) };
    expect(tekrarSayisi(yanlis, v, f1)).toBe(4);
  });

  it("Zorlandıklarım'dan art arda 2 'Hatırladım' ile çıkan girdi +2 alır; listede kalan sayılmaz", () => {
    const s: SinavIlerlemesi = { p: adimlar(true, true, 3), b: { 1: 20000 }, c: turCevaplari(1, false) };
    const listede = { ...s, z: { [f1.id]: { g: 20001, d: 1, k: "s" as const } } };
    expect(tekrarSayisi(listede, v, f1)).toBe(4);
    const cikti = zorlukCevap(listede, f1.id, true, 20002);
    expect(zorlukta(cikti, f1.id)).toBe(false);
    expect(tekrarSayisi(cikti, v, f1)).toBe(6);
  });

  it("olgunluklar: toplanan girdilerin aşamaları, zorlandıklar Ham Bal", () => {
    const s: SinavIlerlemesi = { p: adimlar(true, true, 3), b: { 1: 20000 }, c: turCevaplari(1, false) };
    const t = toplananlar(s, v, d);
    const zor = new Set(zorlandiklarim(s, v, d, t).map((x) => x.girdi.id));
    expect(zor.has(f1.id)).toBe(true);
    const o = olgunluklar(s, v, t, zor);
    expect(o.get(f1.id)).toBe("ham");
    const temiz = olgunluklar({ ...s, c: turCevaplari(1, true) }, v, t, new Set());
    expect(temiz.get(f1.id)).toBe("muhur");
  });
});
