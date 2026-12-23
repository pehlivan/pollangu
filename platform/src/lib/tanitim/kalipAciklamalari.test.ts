import { describe, expect, it } from "vitest";
import { PAKETLER } from "@/lib/icerik/paketler";
import { KALIP_ADRESLERI, KALIP_SAYFALI_DILLER } from "./kalipAdresleri";
import { kalipAnahtari } from "./kaliplar";
import { KALIP_ACIKLAMALARI, ONE_CIKAN_KALIPLAR, oneCikanKaliplar, vurguParcalari } from "./kalipAciklamalari";

const kaliplari = (kod: string) =>
  new Set(PAKETLER[`tr>${kod}`]!.seviyeler.flatMap((s) => s.kaliplar.map((k) => kalipAnahtari(k.kalip))));

describe("kalıp açıklamaları", () => {
  it("yalnız kalıp sayfası yayında olan dillerde, her açıklama paketteki bir kalıba ait", () => {
    for (const [kod, dosya] of Object.entries(KALIP_ACIKLAMALARI)) {
      expect(KALIP_SAYFALI_DILLER).toContain(kod);
      const var_ = kaliplari(kod);
      for (const anahtar of Object.keys(dosya)) expect(var_.has(anahtar), anahtar).toBe(true);
    }
  });

  it("'farkı' bağlantısı paketteki başka bir kalıba gider", () => {
    for (const [kod, dosya] of Object.entries(KALIP_ACIKLAMALARI)) {
      const var_ = kaliplari(kod);
      for (const [anahtar, a] of Object.entries(dosya)) {
        expect(var_.has(a.fark.kalip), `${anahtar} → ${a.fark.kalip}`).toBe(true);
        expect(a.fark.kalip).not.toBe(anahtar);
      }
    }
  });

  it("şablon değil: hiçbir cümle iki açıklamada tekrar etmez, '*' işaretleri eşli", () => {
    for (const dosya of Object.values(KALIP_ACIKLAMALARI)) {
      const gorulen = new Map<string, string>();
      for (const [anahtar, a] of Object.entries(dosya)) {
        for (const metin of [a.anlam, a.kullanim, a.hata, a.fark.metin]) {
          expect(metin.split("*").length % 2, `${anahtar}: ${metin}`).toBe(1);
          for (const cumle of metin.split(/(?<=[.!?])\s+/)) {
            if (cumle.length < 30) continue;
            expect(gorulen.get(cumle), `"${cumle}" hem ${gorulen.get(cumle)} hem ${anahtar}`).toBeUndefined();
            gorulen.set(cumle, anahtar);
          }
        }
      }
    }
  });

  it("İngilizcede en az 50 kalıp açıklanmış", () => {
    expect(Object.keys(KALIP_ACIKLAMALARI.en!).length).toBeGreaterThanOrEqual(50);
  });

  it("vurgu parçaları", () => {
    expect(vurguParcalari("Örnek: *I am* (ben)")).toEqual([
      { metin: "Örnek: ", hedef: false },
      { metin: "I am", hedef: true },
      { metin: " (ben)", hedef: false },
    ]);
  });

  it("öne çıkan kalıplar: 12–20 tane, hepsinin adresi var", () => {
    for (const [kod, liste] of Object.entries(ONE_CIKAN_KALIPLAR)) {
      expect(KALIP_SAYFALI_DILLER).toContain(kod);
      expect(liste.length).toBeGreaterThanOrEqual(12);
      expect(liste.length).toBeLessThanOrEqual(20);
      expect(new Set(liste).size).toBe(liste.length);
      for (const k of liste) expect(KALIP_ADRESLERI[kod]!.adresler[k], k).toBeTruthy();
      expect(oneCikanKaliplar(kod)).toHaveLength(liste.length);
    }
    expect(oneCikanKaliplar("en", 4).map((k) => k.slug)).toEqual(["i-am", "there-is-a", "i-like", "i-want-to"]);
  });
});
