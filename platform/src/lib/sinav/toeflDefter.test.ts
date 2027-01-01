import { describe, expect, it } from "vitest";
import parcaHam from "../../../icerik/toefl/parcalar.json";
import notHam from "../../../icerik/toefl/notlar.json";
import programHam from "../../../icerik/toefl/program.json";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { zorlukYeniHata } from "./defter";
import { toeflDogrula, toeflSeviyesi } from "./toefl";
import { toeflBasladiMi, toeflFlowerId, toeflGirdileri, toeflToplananlar, toeflZorlandiklarim } from "./toeflDefter";
import { TOEFL_SEVIYESI, type ToeflIlerlemesi } from "./toeflIlerleme";

const v = toeflDogrula(parcaHam, notHam, programHam);
const girdiler = toeflGirdileri(v);
const p1 = v.parcalar[0]!;
const okuBitti = "A".repeat(p1.oku.sorular.length);

describe("toeflGirdileri", () => {
  it("30 kalıp notu t-f01…t-f30, notlar.json kuralı ve yapısıyla", () => {
    const k = girdiler.filter((g) => g.tur === "kalip");
    expect(k.map((g) => g.id)).toEqual(Array.from({ length: 30 }, (_, i) => toeflFlowerId(i + 1)));
    expect(k[0]!.aciklama).toContain(v.notlar.get(1)!.yapi);
    expect(k[0]!.aciklama).not.toContain("*");
  });

  it("her Parça'nın kelimeleri t-w-<slug>, tekil; örnek cümle okuma metninden", () => {
    const w = girdiler.filter((g) => g.tur === "kelime");
    expect(w).toHaveLength(v.parcalar.reduce((n, p) => n + p.petek_defteri.kelimeler.length, 0));
    expect(new Set(girdiler.map((g) => g.id)).size).toBe(girdiler.length);
    const swarm = w.find((g) => g.id === "t-w-swarm")!;
    expect(swarm.parca).toBe(1);
    if (swarm.ornek) expect(p1.oku.metin.join(" ")).toContain(swarm.ornek);
    expect(w.filter((g) => g.ornek).length).toBeGreaterThan(w.length / 2);
  });
});

describe("toplananlar ve Zorlandıklarım", () => {
  it("boş ilerlemede hiçbir şey", () => {
    expect(toeflToplananlar({}, v)).toEqual([]);
    expect(toeflBasladiMi({})).toBe(false);
    expect(toeflBasladiMi({ g: { 1: { o: "A-" } } })).toBe(true);
  });

  it("Oku bitince Parça kelimeleri; yarım Oku saymaz; Flower'a başlayınca kalıbı", () => {
    expect(toeflToplananlar({ g: { 1: { o: okuBitti.slice(1) + "-" } } }, v)).toEqual([]);
    const t = toeflToplananlar({ g: { 1: { o: okuBitti } } }, v);
    expect(t.map((g) => g.en)).toEqual(p1.petek_defteri.kelimeler);
    const kalip = toeflSeviyesi(v).kaliplar[0]!;
    const p = { [cicekAnahtari(TOEFL_SEVIYESI, kalip)]: "22200000.00000000.00000000.00000000" };
    expect(toeflToplananlar({ p }, v).map((g) => g.id)).toEqual(["t-f01"]);
    expect(toeflToplananlar({ b: { 2: 100 } }, v).map((g) => g.id)).toEqual(["t-f02"]);
  });

  it("z'deki t-fNN (Soru Turu yanlışı) toplanmışsa Zorlandıklarım'da", () => {
    const z = zorlukYeniHata(
      zorlukYeniHata({} as ToeflIlerlemesi, ["t-f01", "t-f05"], "s", 20000),
      ["t-w-swarm"],
      "m",
      20000,
    ).z;
    const s = { b: { 1: 100 }, z };
    expect(toeflZorlandiklarim(s, v).map((x) => [x.girdi.id, x.neden])).toEqual([["t-f01", "s"]]);
  });
});
