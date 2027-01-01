import { describe, expect, it } from "vitest";
import dosyaHam from "../../../icerik/ielts/ielts-academic-dosyalar.json";
import notHam from "../../../icerik/ielts/ielts-academic-notlar.json";
import programHam from "../../../icerik/ielts/ielts-academic-program.json";
import { cicekAnahtari } from "@/lib/ogrenme/cicekPuani";
import { zorlukCevap, zorlukYeniHata } from "./defter";
import { IELTS_SEVIYESI } from "./ielts";
import { akademikDogrula, akademikSeviyesi, gruptakiSorular, yaziliMi } from "./ieltsAcademic";
import {
  akademikBasladiMi,
  akademikCevapId,
  akademikDefterBoyu,
  akademikFlowerId,
  akademikGirdileri,
  akademikIdMi,
  akademikToplananlar,
  akademikTurId,
  akademikZorlandiklarim,
} from "./ieltsAcademicDefter";

const v = akademikDogrula(dosyaHam, notHam, programHam);
const girdiler = akademikGirdileri(v);

describe("akademikGirdileri", () => {
  it("30 kalıp notu ia-f01…ia-f30, notlardaki anlam ve kuralla", () => {
    const k = girdiler.filter((g) => g.tur === "kalip");
    expect(k.map((g) => g.id)).toEqual(Array.from({ length: 30 }, (_, i) => akademikFlowerId(i + 1)));
    expect(k[0]!.tr).toBe(v.notlar.get(1)!.anlam);
    expect(k[0]!.aciklama).toBe(v.notlar.get(1)!.kural);
    // Kimlik notlardaki petek_id ile aynı.
    expect(k.every((g) => v.notlar.get(g.flower)!.petek_id === g.id)).toBe(true);
  });

  it("kelimeler ia-w-<slug> (tekrarlar tek girdi), örnek cümle makaleden; akademik dil ia-d-<dosya>-<sıra>", () => {
    const w = girdiler.filter((g) => g.tur === "kelime");
    const tum = new Set(v.dosyalar.flatMap((d) => d.petek_defteri.kelimeler));
    expect(w).toHaveLength(tum.size);
    expect(w.every((g) => /^ia-w-[a-z0-9-]+$/.test(g.id))).toBe(true);
    const bunk = w.find((g) => g.id === "ia-w-bunk")!;
    expect(bunk.dosya).toBe(1);
    expect(bunk.ornek?.toLowerCase()).toContain("bunk");
    const dil = girdiler.filter((g) => g.tur === "dil");
    expect(dil).toHaveLength(v.dosyalar.reduce((n, d) => n + d.petek_defteri.dil.length, 0));
    expect(dil[0]!.id).toBe("ia-d-1-1");
  });

  it("kimlikler tekil ve hepsi ia-; her yazılı soru ve Dosya Turu maddesi için hata girdisi", () => {
    expect(new Set(girdiler.map((g) => g.id)).size).toBe(girdiler.length);
    expect(girdiler.every((g) => akademikIdMi(g.id))).toBe(true);
    const d1 = v.dosyalar[0]!;
    const yazili = gruptakiSorular(d1.oku.soru_gruplari).findIndex(({ g }) => yaziliMi(g.tip));
    expect(girdiler.find((g) => g.id === akademikCevapId(1, "o", yazili + 1))?.tur).toBe("cevap");
    const t = girdiler.find((g) => g.id === akademikTurId(1, 1))!;
    expect([t.tur, t.en, t.tr]).toEqual(["tur", d1.dosya_turu.maddeler[0]!.cumle, d1.dosya_turu.maddeler[0]!.cevap]);
    expect(akademikDefterBoyu(v)).toBe(girdiler.filter((g) => g.tur !== "cevap" && g.tur !== "tur").length);
  });
});

describe("Academic toplananlar ve Zorlandıklarım", () => {
  it("boş ilerlemede hiçbir şey", () => {
    expect(akademikToplananlar({}, v)).toEqual([]);
    expect(akademikBasladiMi(undefined)).toBe(false);
    expect(akademikBasladiMi({ g: { 1: { o: "1111111" } } })).toBe(true);
  });

  it("Oku bitince Dosya'nın kelime ve dil girdileri; Flower'a başlayınca kalıbı", () => {
    const t = akademikToplananlar({ g: { 2: { o: "1101111" } } }, v);
    expect(t.length).toBeGreaterThan(0);
    expect(t.every((g) => g.dosya === 2 && (g.tur === "kelime" || g.tur === "dil"))).toBe(true);
    const kalip = akademikSeviyesi(v).kaliplar[0]!;
    const p = { [cicekAnahtari(IELTS_SEVIYESI, kalip)]: "22200000.00000000.00000000.00000000" };
    expect(akademikToplananlar({ p }, v).map((g) => g.id)).toEqual(["ia-f01"]);
    expect(akademikToplananlar({ b: { 4: 100 } }, v).map((g) => g.id)).toEqual(["ia-f04"]);
  });

  it("yazım ve Dosya Turu girdileri yalnız Zorlandıklarım'dayken; 2 doğru tekrar listeden çıkarır", () => {
    const i = gruptakiSorular(v.dosyalar[0]!.oku.soru_gruplari).findIndex(({ g }) => yaziliMi(g.tip));
    const c = akademikCevapId(1, "o", i + 1);
    const g = akademikTurId(1, 2);
    let s = zorlukYeniHata({}, [c], "y", 20000);
    s = zorlukYeniHata(s, [g], "s", 20000);
    // Yazılı olmayan sorunun kimliği girdi değildir.
    expect(girdiler.some((x) => x.id === akademikCevapId(1, "o", 1))).toBe(false);
    expect(akademikZorlandiklarim(s, v).map((x) => [x.girdi.id, x.neden])).toEqual([
      [c, "y"],
      [g, "s"],
    ]);
    const s2 = zorlukCevap(zorlukCevap(s, g, true, 20001), g, true, 20002);
    expect(akademikZorlandiklarim(s2, v).map((x) => x.girdi.id)).toEqual([c]);
  });
});
