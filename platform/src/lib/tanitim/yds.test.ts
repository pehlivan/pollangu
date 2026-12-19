import { describe, expect, it } from "vitest";
import { adresSorunlari, SLUG_BICIMI } from "./kaliplar";
import {
  soruNumaralari,
  YDS_ADRESLERI,
  YDS_OZETI,
  YDS_PAKETI,
  YDS_SAYFALARI,
  ydsKimlik,
  ydsKomsulari,
  ydsSayfasiMetni,
  ydsTurGruplari,
  yildizsiz,
} from "./yds";

describe("YDS tanıtım sayfaları", () => {
  it("adres dosyası kalıplarla eşit ve sağlam (değilse: npm run kalip:adres -- yds)", () => {
    expect(adresSorunlari(YDS_PAKETI, YDS_ADRESLERI)).toEqual([]);
    expect(YDS_SAYFALARI).toHaveLength(90);
    for (const s of YDS_SAYFALARI) expect(s.slug).toMatch(SLUG_BICIMI);
    expect(YDS_SAYFALARI[0]!.slug).toBe("this-decline-is-largely-due-to");
  });

  it("sayılar içerikten", () => {
    expect(YDS_OZETI).toMatchObject({ kalip: 90, cumle: 720, soru: 270, tur: 9 });
    expect(YDS_OZETI.kelime).toBeGreaterThan(500);
  });

  it("her kalıpta kural notu, 8 cümle ve tek örnek soru (boşluk doldurma)", () => {
    for (const s of YDS_SAYFALARI) {
      expect(s.not, s.slug).toBeTruthy();
      expect(s.cumleler, s.slug).toHaveLength(8);
      expect(s.soru?.tip, s.slug).toBe("Boşluk doldurma");
      expect(s.soru?.flower).toBe(s.no);
    }
    const ilk = YDS_SAYFALARI[0]!;
    expect(ilk.cumleler[0]).toEqual({
      cumle: "This decline is largely due to rising costs",
      ceviri: "Bu düşüş büyük ölçüde artan maliyetlerden kaynaklanıyor",
      alternatif: "This decline is largely owing to rising costs",
    });
    expect(ilk.kelimeler.map((k) => k.en)).toContain("due to");
  });

  it("başlık ve açıklama şablonu; açıklama 160 harfi aşmaz", () => {
    const m = ydsSayfasiMetni(YDS_SAYFALARI[0]!);
    expect(m.baslik).toBe("YDS “This decline is largely due to” kalıbı: Sebep ve sonuç (Kelime 1–6)");
    expect(m.aciklama).toMatch(/^due to, bir sonucun sebebini verir/);
    expect(m.aciklama).toMatch(/8 örnek cümle ve YDS tarzı soru\.$/);
    for (const s of YDS_SAYFALARI) {
      const x = ydsSayfasiMetni(s);
      expect(x.aciklama.length, s.slug).toBeLessThanOrEqual(160);
      expect(x.aciklama, s.slug).not.toContain("*");
    }
    expect(new Set(YDS_SAYFALARI.map((s) => ydsSayfasiMetni(s).baslik)).size).toBe(90);
  });

  it("soru türü grupları, kimlikler ve komşular", () => {
    const g = ydsTurGruplari();
    expect(g).toHaveLength(9);
    expect(g.reduce((t, x) => t + x.sayfalar.length, 0)).toBe(90);
    expect(g[0]).toMatchObject({ ad: "Kelime", numaralar: "1–6", kimlik: "kelime" });
    expect(ydsKimlik("Cümle tamamlama")).toBe("cumle-tamamlama");
    expect(ydsKimlik("Anlamca en yakın")).toBe("anlamca-en-yakin");
    expect(soruNumaralari("Diyalog (63-67)")).toBe("63–67");
    expect(yildizsiz("*due to* edattır")).toBe("due to edattır");
    const k = ydsKomsulari(1);
    expect(k.onceki).toBeUndefined();
    expect(k.sonraki?.no).toBe(2);
    expect(k.konu.every((x) => x.konu === "Sebep ve sonuç" && x.no !== 1)).toBe(true);
  });
});
