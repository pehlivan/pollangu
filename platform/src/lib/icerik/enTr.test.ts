import { describe, expect, it } from "vitest";
import { cevapDogruMu, yaprakCevabiDogruMu } from "@/lib/ogrenme/cevap";
import { KELIME_SOZLUKLERI } from "@/lib/kelime/sozlukler";
import { kalipKur, turkceHarfsiz, turkceKucuk } from "./enTr";
import { PAKETLER } from "./paketler";
import { birlestir, ilerlemeAnahtari, tamCumle } from "./yardimci";

describe("İngilizce → Türkçe: kalıp kurma", () => {
  it("üç Birleşim türü de birlestir ile tam cümleyi verir", () => {
    expect(birlestir(kalipKur("Bu çok", "Kalıp + Kelime")!, "pahalı")).toBe("Bu çok pahalı");
    expect(birlestir(kalipKur("lütfen", "Kelime + Kalıp")!, "Bir çay")).toBe("Bir çay lütfen");
    expect(birlestir(kalipKur("Yakınlarda bir ... var mı", "Kelime ortada")!, "eczane")).toBe(
      "Yakınlarda bir eczane var mı",
    );
  });

  it("uymayan kalıp reddedilir", () => {
    expect(kalipKur("Bir ... var", "Kalıp + Kelime")).toBeNull();
    expect(kalipKur("Bir çay", "Kelime ortada")).toBeNull();
    expect(kalipKur("Bir çay", "Bilinmeyen")).toBeNull();
  });

  it("Türkçe küçük harf ve harfsiz biçim", () => {
    expect(turkceKucuk("IŞIK İzmir")).toBe("ışık izmir");
    expect(turkceHarfsiz("Meşgulüm, çok güzel ağaç")).toBe("mesgulum, cok guzel agac");
  });
});

describe("İngilizce → Türkçe paketi", () => {
  const p = PAKETLER["en>tr"]!;

  it("5 seviye × 90 çiçek × 8 yaprak, kaynak İngilizce", () => {
    expect(p).toMatchObject({ kaynakDil: "en", hedefDil: "tr" });
    expect(p.seviyeler.map((s) => s.kaliplar.length)).toEqual([90, 90, 90, 90, 90]);
    for (const s of p.seviyeler) for (const k of s.kaliplar) expect(k.ogeler).toHaveLength(8);
  });

  it("her çiçeğin İngilizce kural notu var", () => {
    for (const s of p.seviyeler) for (const k of s.kaliplar) expect(k.not, k.grup).toBeTruthy();
  });

  it("ilk çiçek: Merhaba, benim adım …", () => {
    const k = p.seviyeler[0]!.kaliplar[0]!;
    expect(k.grup).toMatch(/^Flower 01 \| /);
    expect(tamCumle(k, k.ogeler[0]!)).toMatch(/^Merhaba, benim adım /);
    expect(ilerlemeAnahtari(0, k, k.ogeler[0]!)).toMatch(/^0\|Flower 01 \| .*\|Merhaba/);
  });

  it("kelimeler sözlüğü: İngilizce anlamlı, tr: önekli", () => {
    const s = KELIME_SOZLUKLERI["en>tr"]!;
    expect(Object.keys(s.kelimeler).length).toBeGreaterThan(1400);
    for (const [id, k] of Object.entries(s.kelimeler)) {
      expect(id).toMatch(/^tr:/);
      expect(k.a?.en, id).toBeTruthy();
    }
    // Aynı yazılışlı iki kelime tek kartta: yüz = face; hundred.
    expect(s.kelimeler["tr:yüz"]?.t).toEqual(expect.arrayContaining(["noun", "number"]));
  });
});

describe("Türkçe cevap hoşgörüsü", () => {
  it("Türkçe harfler olmadan da doğru", () => {
    expect(cevapDogruMu("Bugun cok mesgulum", "Bugün çok meşgulüm")).toBe(true);
    expect(cevapDogruMu("Isik acik", "Işık açık")).toBe(true);
    expect(cevapDogruMu("istanbul", "İstanbul")).toBe(true);
    expect(cevapDogruMu("ISTANBUL", "İstanbul")).toBe(true);
  });

  it("yaprak: kelime başta, ortada ve sonda", () => {
    expect(yaprakCevabiDogruMu("bir cay", "… lütfen", "Bir çay", "Bir çay lütfen")).toBe(true);
    expect(yaprakCevabiDogruMu("Bir cay lutfen", "… lütfen", "Bir çay", "Bir çay lütfen")).toBe(true);
    expect(yaprakCevabiDogruMu("eczane", "Yakınlarda bir … var mı", "eczane", "Yakınlarda bir eczane var mı")).toBe(
      true,
    );
    expect(yaprakCevabiDogruMu("pahali", "Bu çok", "pahalı", "Bu çok pahalı")).toBe(true);
    expect(yaprakCevabiDogruMu("ucuz", "Bu çok", "pahalı", "Bu çok pahalı")).toBe(false);
  });

  it("küçük yazım hatası kabul", () => {
    expect(yaprakCevabiDogruMu("pahli", "Bu çok", "pahalı", "Bu çok pahalı")).toBe(true);
  });
});
