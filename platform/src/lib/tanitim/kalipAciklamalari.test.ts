import { describe, expect, it } from "vitest";
import { PAKETLER } from "@/lib/icerik/paketler";
import { KALIP_ADRESLERI, KALIP_SAYFALI_DILLER } from "./kalipAdresleri";
import { kalipAnahtari, kalipSayfalari } from "./kaliplar";
import {
  KALIP_ACIKLAMALARI,
  ONE_CIKAN_KALIPLAR,
  oneCikanKaliplar,
  vurguParcalari,
  zenginMi,
  zenginSayfaMetni,
} from "./kalipAciklamalari";
import { tamCumle } from "@/lib/icerik/yardimci";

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
        for (const metin of [a.anlam, a.kullanim, a.hata, a.fark.metin, a.zaman, a.ozet, a.formul].filter(
          (m): m is string => !!m,
        )) {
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

  it("zengin sayfalar: Tohum A1'in bütün kalıpları ve sıradaki partiler; yarım zengin kalıp yok", () => {
    const sayfalar = kalipSayfalari(PAKETLER["tr>en"]!, KALIP_ADRESLERI.en!);
    const a1 = sayfalar.filter((s) => s.cicekler[0]!.cef === "A1").map((s) => s.anahtar);
    expect(a1).toHaveLength(90);
    for (const k of a1) expect(zenginMi(KALIP_ACIKLAMALARI.en![k]), k).toBe(true);
    const zengin = Object.entries(KALIP_ACIKLAMALARI.en!).filter(([, a]) => zenginMi(a));
    expect(zengin.length).toBeGreaterThanOrEqual(300);
    // Partiler sırayla eklenir: zengin olmayan bir kalıptan sonra zengin kalıp gelmez.
    const sira = sayfalar.map((s) => zenginMi(KALIP_ACIKLAMALARI.en![s.anahtar]));
    expect(sira.indexOf(false) === -1 || !sira.slice(sira.indexOf(false)).includes(true)).toBe(true);
    for (const [k, a] of Object.entries(KALIP_ACIKLAMALARI.en!)) {
      const alanlar = [a.ozet, a.formul, a.zaman, a.alistirma].filter(Boolean).length;
      expect(alanlar === 0 || alanlar === 4, k).toBe(true);
      if (a.tarih) {
        expect(zenginMi(a), `${k}: tarih yalnız zengin açıklamada`).toBe(true);
        expect(a.tarih <= new Date().toISOString().slice(0, 10), k).toBe(true);
      }
    }
  });

  it("alıştırmalar: sayfalar arasında ve paketteki cümlelerle tekrar etmez", () => {
    const norm = (m: string) =>
      m
        .toLowerCase()
        .replace(/[^a-z' ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    const paket = PAKETLER["tr>en"]!;
    const paketteki = new Set(
      paket.seviyeler.flatMap((s) => s.kaliplar.flatMap((k) => k.ogeler.map((y) => norm(tamCumle(k, y))))),
    );
    const gorulen = new Map<string, string>();
    for (const [anahtar, a] of Object.entries(KALIP_ACIKLAMALARI.en!)) {
      for (const al of a.alistirma ?? []) {
        const n = norm(al.en);
        expect(paketteki.has(n), `${anahtar}: "${al.en}" pakette var`).toBe(false);
        expect(gorulen.get(n), `"${al.en}" hem ${gorulen.get(n)} hem ${anahtar}`).toBeUndefined();
        gorulen.set(n, anahtar);
        expect(al.tr).not.toContain("*");
        expect(al.en).not.toContain("*");
      }
    }
  });

  it("zengin başlık ve meta: kalıp adıyla başlar, açıklama ≤170 harf ve özetle başlar", () => {
    for (const [k, a] of Object.entries(KALIP_ACIKLAMALARI.en!)) {
      if (!zenginMi(a)) continue;
      const m = zenginSayfaMetni(k, a, 8);
      expect(m.baslik).toBe(`${k} ne demek? Kullanımı ve örnek cümleler | Pollangu`);
      expect(m.aciklama.startsWith(a.ozet)).toBe(true);
      expect(m.aciklama.length).toBeLessThanOrEqual(170);
    }
  });
});
