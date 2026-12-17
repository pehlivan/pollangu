import { describe, expect, it } from "vitest";
import type { DonemOzeti } from "@/lib/rozet/ozet";
import { ilerlemeKarti, ozetKarti, rozetKarti, satirlaraBol, SITE_ADRESI } from "./kart";

describe("rozetKarti", () => {
  it("rozet adını, açıklamasını ve görselini taşır", () => {
    const k = rozetKarti("ilk-isik")!;
    expect(k.etiket).toBe("YENİ ROZET");
    expect(k.baslik).toBe("İlk Işık");
    expect(k.alt).toContain("ilk güneş");
    expect(k.gorsel).toBe("/img/rozet/ilk-isik.svg");
    expect(k.metin).toContain(SITE_ADRESI);
    expect(k.dosyaAdi).toBe("pollangu-rozet-ilk-isik.png");
  });

  it("kademeli rozette kademe başlığını ve görselini kullanır", () => {
    const k = rozetKarti("seviye-tohum@2")!;
    expect(k.gorsel).toBe("/img/rozet/seviye-tohum-2.svg");
    expect(k.dosyaAdi).toBe("pollangu-rozet-seviye-tohum-2.png");
  });

  it("bilinmeyen rozette null", () => {
    expect(rozetKarti("yok-boyle-rozet")).toBeNull();
  });
});

describe("ozetKarti", () => {
  it("haftalık özetin sayılarını ve ilk rozetini gösterir", () => {
    const o = {
      tur: "hafta",
      bas: 0,
      son: 6,
      anahtar: "h:2026-W51",
      baslik: "Geçen haftan",
      aralik: "14–20 Aralık",
      rozetSayisi: 2,
      rozetler: ["ilk-isik", "ilk-cicek"],
      cicek: 12,
      gunes: 1250,
      enIyiSira: null,
      siradaki: null,
    } as DonemOzeti;
    const k = ozetKarti(o);
    expect(k.etiket).toBe("HAFTALIK ÖZET");
    expect(k.sayilar).toEqual([
      ["12", "çiçek 🌸"],
      ["1.250", "güneş ☀️"],
      ["2", "rozet"],
    ]);
    expect(k.gorsel).toBe("/img/rozet/ilk-isik.svg");
    expect(k.metin).toContain("bu hafta 12 çiçek");
    expect(k.dosyaAdi).toBe("pollangu-haftalik-ozet-h-2026-w51.png");
  });
});

describe("ilerlemeKarti", () => {
  it("seviyeyi ve sayıları anlatır, kişisel bilgi taşımaz", () => {
    const k = ilerlemeKarti({ dilAdi: "İngilizce", seviyeAd: "Filiz", cef: "A2", xp: 1200, cicek: 30, seri: 5 });
    expect(k.etiket).toBe("İNGİLİZCE • A2");
    expect(k.baslik).toBe("Filiz seviyesindeyim!");
    expect(k.sayilar[1]).toEqual(["1.200", "XP ☀️"]);
    expect(k.dosyaAdi).toBe("pollangu-ilerleme-ingilizce-filiz.png");
  });
});

describe("satirlaraBol", () => {
  const olc = (s: string) => s.length * 10;
  it("genişliğe göre böler", () => {
    expect(satirlaraBol("bir iki üç dört beş", 80, olc)).toEqual(["bir iki", "üç dört", "beş"]);
  });
  it("sığmayan son satırı … ile keser", () => {
    expect(satirlaraBol("bir iki üç dört beş altı yedi", 75, olc, 2)).toEqual(["bir iki", "üç…"]);
  });
  it("tek uzun kelimeyi kendi satırına koyar", () => {
    expect(satirlaraBol("çokçokuzunkelime kısa", 80, olc)).toEqual(["çokçokuzunkelime", "kısa"]);
  });
});
