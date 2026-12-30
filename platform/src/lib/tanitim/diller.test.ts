import { describe, expect, it } from "vitest";
import { PAKETLER } from "@/lib/icerik/paketler";
import {
  belirtmeHali,
  DIL_ADRESLERI,
  dilListesi,
  dilSayfasiMetni,
  hazirDiller,
  ornekCicek,
  seviyeOzetleri,
} from "./diller";

describe("tanıtım dil sayfaları", () => {
  it("yayındaki her paketin bir dil sayfası adresi var", () => {
    // Tanıtım sayfaları Türkçe konuşanlar içindir (tr>…); İngilizce → Türkçe tanıtımı sonra.
    for (const cift of Object.keys(PAKETLER).filter((c) => c.startsWith("tr>")))
      expect(DIL_ADRESLERI[cift.split(">")[1]!], cift).toBeTruthy();
  });

  it("hazır diller paketlerden çıkar, site sırasıyla", () => {
    const d = hazirDiller(PAKETLER);
    expect(d.map((x) => x.kod)).toEqual(["en", "es", "de", "fr", "it", "ru", "ar"]);
    expect(d[0]).toMatchObject({ ad: "İngilizce", adres: "ingilizce", bayrak: "usa" });
    expect(hazirDiller({ "tr>es": 1, "tr>en": 1, "de>en": 1 }).map((x) => x.kod)).toEqual(["en", "es"]);
  });

  it("dil listesi Türkçe bağlaçla yazılır", () => {
    expect(dilListesi(["İngilizce"])).toBe("İngilizce");
    expect(dilListesi(["A", "B", "C"])).toBe("A, B ve C");
  });

  it("seviye özetleri içerikten sayılır", () => {
    const p = PAKETLER["tr>es"]!;
    const o = seviyeOzetleri(p);
    expect(o.map((s) => s.cef)).toEqual(p.seviyeler.map((s) => s.cef));
    expect(o[0]!.cicek).toBe(p.seviyeler[0]!.kaliplar.length);
    expect(o[0]!.cumle).toBe(p.seviyeler[0]!.kaliplar.reduce((t, k) => t + k.ogeler.length, 0));
  });

  it("örnek çiçek paketteki ilk çiçektir: 8 yaprak, tam cümle ve okunuş paketten", () => {
    for (const p of Object.values(PAKETLER)) {
      const c = ornekCicek(p);
      expect(c.yapraklar).toHaveLength(8);
      const k = p.seviyeler[0]!.kaliplar.find((x) => x.ogeler.length >= 8)!;
      c.yapraklar.forEach((y, i) => {
        expect(y.ceviri).toBe(k.ogeler[i]!.ceviri);
        expect(y.okunus).toBe(k.ogeler[i]!.okunus);
      });
    }
    const en = ornekCicek(PAKETLER["tr>en"]!);
    expect(en.kalip).toBe("I am …");
    expect(en.yapraklar[0]!.cumle).toBe("I am a student");
    expect(ornekCicek(PAKETLER["tr>ar"]!).yon).toBe("rtl");
    expect(ornekCicek(PAKETLER["tr>ar"]!).yapraklar[0]!.okunus).toBeTruthy();
  });
});

describe("dil sayfası metinleri", () => {
  it("belirtme hâli", () => {
    expect(["İngilizce", "Arapça", "Rusça", "Almanca"].map(belirtmeHali)).toEqual([
      "İngilizceyi",
      "Arapçayı",
      "Rusçayı",
      "Almancayı",
    ]);
  });

  it("başlık ve açıklama dili ve 'ücretsiz'i içerir, açıklama ~150 karakteri geçmez", () => {
    for (const d of hazirDiller(PAKETLER)) {
      const m = dilSayfasiMetni(d, PAKETLER[`tr>${d.kod}`]!);
      expect(m.baslik).toContain(d.ad);
      expect(m.baslik.length + " · Pollangu".length).toBeLessThanOrEqual(60);
      expect(m.aciklama).toContain("ücretsiz");
      expect(m.aciklama.length).toBeGreaterThanOrEqual(150);
      expect(m.aciklama.length).toBeLessThanOrEqual(160);
      expect(m.h1).toBe(`Ücretsiz ${d.ad} öğren`);
      expect(m.sss.length).toBeGreaterThanOrEqual(3);
      expect(m.sss.length).toBeLessThanOrEqual(8);
    }
  });
});
