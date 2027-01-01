import { describe, expect, it } from "vitest";
import sahneHam from "../../../icerik/ielts/sahneler.json";
import notHam from "../../../icerik/ielts/notlar.json";
import programHam from "../../../icerik/ielts/program.json";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { zorlukCevap, zorlukCikar, zorlukYeniHata } from "./defter";
import { ieltsDogrula, ieltsSeviyesi, IELTS_SEVIYESI } from "./ielts";
import {
  ieltsBasladiMi,
  ieltsCevapId,
  ieltsDefterBoyu,
  ieltsFlowerId,
  ieltsGirdileri,
  ieltsToplananlar,
  ieltsZorlandiklarim,
  slugla,
} from "./ieltsDefter";
import { ieltsCoz } from "./ieltsIlerleme";
import { zorlukCoz } from "./ilerleme";

const v = ieltsDogrula(sahneHam, notHam, programHam);
const girdiler = ieltsGirdileri(v);

describe("ieltsGirdileri", () => {
  it("30 kalıp notu i-f01…i-f30, notlar.json'daki kuralla", () => {
    const k = girdiler.filter((g) => g.tur === "kalip");
    expect(k.map((g) => g.id)).toEqual(Array.from({ length: 30 }, (_, i) => ieltsFlowerId(i + 1)));
    expect(k[0]!.aciklama).toBe(v.notlar.get(1)!.kural);
    expect(k[0]!.tr).toBe(v.sahneler[0]!.flowers[0]!.anlam);
  });

  it("kelimeler i-w-<slug>, Sahne notlarındaki '… kelimeleri:' listesinden; öbür notlar ayrı girdi", () => {
    const w = girdiler.filter((g) => g.tur === "kelime");
    expect(w.length).toBeGreaterThan(50);
    expect(w.every((g) => /^i-w-[a-z0-9-]+$/.test(g.id))).toBe(true);
    expect(w.find((g) => g.id === "i-w-furnished-unfurnished")?.en).toBe("furnished / unfurnished");
    const n = girdiler.filter((g) => g.tur === "not");
    expect(n.length).toBeGreaterThanOrEqual(10);
    expect(n.find((g) => g.id === "i-n-1-3")?.en).toBe("Mektup tonu kartı");
  });

  it("kimlikler tekil; her tamamlama sorusu ve Sahne Turu maddesi için yazım girdisi", () => {
    expect(new Set(girdiler.map((g) => g.id)).size).toBe(girdiler.length);
    const s1 = v.sahneler[0]!;
    const i = s1.oku.sorular.findIndex((q) => q.tip === "tamamlama");
    expect(girdiler.find((g) => g.id === ieltsCevapId(1, "o", i))?.tur).toBe("cevap");
    expect(girdiler.find((g) => g.id === ieltsCevapId(1, "t", 1))?.en).toBe(s1.sahne_turu.maddeler[1]!.cevap);
    expect(ieltsDefterBoyu(v)).toBe(girdiler.filter((g) => g.tur !== "cevap").length);
  });

  it("slugla", () => {
    expect(slugla("Would it be possible to…")).toBe("would-it-be-possible-to");
  });
});

describe("toplananlar ve Zorlandıklarım", () => {
  const kalip = ieltsSeviyesi(v).kaliplar[0]!;
  it("boş ilerlemede hiçbir şey; ilk giriş başlamış sayılmaz", () => {
    expect(ieltsToplananlar({}, v)).toEqual([]);
    expect(ieltsBasladiMi({ i: 1, h: 6 })).toBe(false);
    expect(ieltsBasladiMi({ g: { 1: { o: "111111" } } })).toBe(true);
  });

  it("Oku bitince Sahne'nin kelime ve notları; Flower'a başlayınca kalıbı", () => {
    const t = ieltsToplananlar({ g: { 1: { o: "110111" } } }, v);
    expect(t.some((g) => g.tur === "kalip")).toBe(false);
    expect(t.every((g) => g.sahne === 1 && (g.tur === "kelime" || g.tur === "not"))).toBe(true);
    const p = { [cicekAnahtari(IELTS_SEVIYESI, kalip)]: "22200000.00000000.00000000.00000000" };
    expect(ieltsToplananlar({ p }, v).map((g) => g.id)).toEqual(["i-f01"]);
    expect(ieltsToplananlar({ b: { 2: 100 } }, v).map((g) => g.id)).toEqual(["i-f02"]);
  });

  it("yazım (y) ve kelime sınırı (k) girdileri yalnız hata olunca, Zorlandıklarım'da", () => {
    const id = ieltsCevapId(1, "o", 2);
    let s = zorlukYeniHata({}, [id], "y", 20000);
    s = zorlukYeniHata(s, [ieltsCevapId(1, "l", 0)], "k", 20000);
    const z = ieltsZorlandiklarim(s, v);
    expect(z.map((x) => [x.girdi.id, x.neden])).toEqual([
      [id, "y"],
      [ieltsCevapId(1, "l", 0), "k"],
    ]);
    // Art arda 2 "Hatırladım" ya da "Öğrendim" listeden çıkarır; girdi toplananda kalır.
    const s2 = zorlukCevap(zorlukCevap(s, id, true, 20001), id, true, 20002);
    expect(ieltsZorlandiklarim(s2, v).map((x) => x.girdi.id)).toEqual([ieltsCevapId(1, "l", 0)]);
    expect(ieltsToplananlar(s2, v).some((g) => g.id === id)).toBe(true);
    expect(ieltsZorlandiklarim(zorlukCikar(s, id, "y", 20001), v)).toHaveLength(1);
  });

  it("y ve k nedenleri kayıttan okunur (bulut eşitlemesi)", () => {
    const z = { a: { g: 1, d: 0, k: "y" }, b: { g: 1, d: 0, k: "k" }, c: { g: 1, d: 0, k: "x" } };
    expect(Object.keys(zorlukCoz(z)!)).toEqual(["a", "b"]);
    expect(ieltsCoz({ z }).z).toEqual({ a: { g: 1, d: 0, k: "y" }, b: { g: 1, d: 0, k: "k" } });
  });
});
