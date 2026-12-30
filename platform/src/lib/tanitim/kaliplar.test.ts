import { describe, expect, it } from "vitest";
import { PAKETLER } from "@/lib/icerik/paketler";
import type { DersPaketi } from "@/lib/icerik/sema";
import { tamCumle } from "@/lib/icerik/yardimci";
import { KALIP_ADRESLERI, KALIP_SAYFALI_DILLER } from "./kalipAdresleri";
import {
  adresleriGuncelle,
  adresSorunlari,
  aramaBicimi,
  DIZIN_ESIGI,
  kalipKomsulari,
  kalipListesi,
  kalipListesiMetni,
  kalipSayfalari,
  kalipSayfasiMetni,
  kisalt,
  slugla,
  SLUG_BICIMI,
} from "./kaliplar";
import { DIL_ADRESLERI } from "./diller";

const yaprak = (n: number) => Array.from({ length: n }, (_, i) => ({ kelime: `w${i}`, ceviri: `Ç${i}` }));

/** Küçük deneme paketi: aynı kalıp iki seviyede, bir de çakışan slug. */
const PAKET: DersPaketi = {
  surum: 1,
  kaynakDil: "tr",
  hedefDil: "es",
  seviyeler: [
    {
      ad: "Tohum",
      cef: "A1",
      kaliplar: [
        { grup: "Flower 01 | Tanış", kalip: "Hay", ogeler: yaprak(8) },
        { grup: "Flower 02 | Tanış", kalip: "¿Hay", ogeler: yaprak(8) },
        { grup: "Flower 03 | Sor", kalip: "¿Qué", ogeler: yaprak(8) },
      ],
    },
    {
      ad: "Filiz",
      cef: "A2",
      kaliplar: [
        { grup: "Flower 01 | Sor", kalip: "¿Qué", ogeler: yaprak(8) },
        { grup: "Flower 02 | Sor", kalip: "Estoy", ogeler: yaprak(3) },
      ],
    },
  ],
};

describe("slug", () => {
  it("her dilin özel harflerini Latin'e çevirir", () => {
    expect(slugla("I am")).toBe("i-am");
    expect(slugla("¿Dónde está")).toBe("donde-esta");
    expect(slugla("Ich … gern")).toBe("ich-gern");
    expect(slugla("Ich möchte süß")).toBe("ich-moechte-suess");
    expect(slugla("J'ai")).toBe("j-ai");
    expect(slugla("Il mio amico è")).toBe("il-mio-amico-e");
    expect(slugla("В про́шлом году́ я")).toBe("v-proshlom-godu-ya");
    expect(slugla("Щёлк, объём")).toBe("shchyolk-obyom");
    expect(slugla("‘İndamâ")).toBe("indama");
    expect(slugla("أَنَا")).toBe("");
  });

  it("uzun kalıbı kelime sınırında keser", () => {
    const s = slugla("If we had left the house ten minutes earlier, we wouldn't have");
    expect(s.length).toBeLessThanOrEqual(60);
    expect(s).toBe("if-we-had-left-the-house-ten-minutes-earlier-we-wouldn-t");
  });

  it("aynı kalıbı tek sayfada birleştirir, çakışmada ayırt edici ek koyar", () => {
    const { dosya } = adresleriGuncelle(PAKET);
    expect(dosya.adresler).toEqual({ Hay: "hay", "¿Hay": "hay-soru", "¿Qué": "que", Estoy: "estoy" });
    expect(adresSorunlari(PAKET, dosya)).toEqual([]);
  });

  it("var olan adresleri korur, kalkan kalıbı yönlendirmeye düşürür", () => {
    const eski = { adresler: { Hay: "hay-eski", Eski: "eski" }, yonlendirmeler: {} };
    const { dosya, kaldirilan } = adresleriGuncelle(PAKET, eski);
    expect(dosya.adresler.Hay).toBe("hay-eski");
    expect(kaldirilan).toEqual(["Eski"]);
    expect(dosya.yonlendirmeler).toEqual({ eski: "" });
    expect(adresSorunlari(PAKET, dosya)).toContain('Yönlendirme hedefi yok: eski → ""');
    dosya.yonlendirmeler.eski = "hay-eski";
    expect(adresSorunlari(PAKET, dosya)).toEqual([]);
  });

  it("Arapça slug okunuştan; okunuş yoksa seviye ve sıra", () => {
    const ar: DersPaketi = {
      ...PAKET,
      hedefDil: "ar",
      seviyeler: [
        { ad: "Filiz", cef: "A2", kaliplar: [{ grup: "G", kalip: "أَنَا", kalipOkunus: "Anâ", ogeler: yaprak(8) }] },
        { ad: "Çiçek", cef: "B1", kaliplar: [{ grup: "G", kalip: "لَمْ", ogeler: yaprak(8) }] },
      ],
    };
    expect(Object.values(adresleriGuncelle(ar).dosya.adresler)).toEqual(["ana", "cicek-01"]);
  });
});

describe("yayındaki kalıp adresleri", () => {
  it("her paketin adres dosyası paketle eşit ve sağlam (değilse: npm run kalip:adres)", () => {
    // Kalıp sayfaları Türkçe konuşanlar için (tr>…); İngilizce → Türkçe kursunun sayfası yok.
    for (const [cift, paket] of Object.entries(PAKETLER).filter(([c]) => c.startsWith("tr>"))) {
      const dosya = KALIP_ADRESLERI[paket.hedefDil];
      expect(dosya, cift).toBeTruthy();
      expect(adresSorunlari(paket, dosya!), cift).toEqual([]);
      for (const s of Object.values(dosya!.adresler)) expect(s, cift).toMatch(SLUG_BICIMI);
    }
  });

  it("kalıp sayfalı diller yayında ve dil sayfası var", () => {
    for (const kod of KALIP_SAYFALI_DILLER) {
      expect(PAKETLER[`tr>${kod}`], kod).toBeTruthy();
      expect(DIL_ADRESLERI[kod], kod).toBeTruthy();
    }
  });

  it("İngilizce: I am sayfası paketteki cümlelerle", () => {
    const paket = PAKETLER["tr>en"]!;
    const sayfalar = kalipSayfalari(paket, KALIP_ADRESLERI.en!);
    expect(sayfalar).toHaveLength(450);
    const s = sayfalar.find((x) => x.slug === "i-am")!;
    const k = paket.seviyeler[0]!.kaliplar.find((x) => x.kalip === "I am")!;
    expect(s.cicekler[0]!.cumleler).toEqual(
      k.ogeler.map((o) => ({ cumle: tamCumle(k, o), ceviri: o.ceviri, okunus: o.okunus })),
    );
    expect(s.cicekler[0]).toMatchObject({ seviyeAd: "Tohum", cef: "A1", bolum: "Kendini tanıt" });
  });

  it("her yayındaki sayfa dizine eklenecek kadar dolu", () => {
    for (const paket of Object.values(PAKETLER).filter((p) => p.kaynakDil === "tr"))
      for (const s of kalipSayfalari(paket, KALIP_ADRESLERI[paket.hedefDil]!))
        expect(kalipSayfasiMetni({ ad: "X" }, s).dizinle, `${paket.hedefDil} ${s.slug}`).toBe(true);
  });
});

describe("kalıp listesi metni", () => {
  it("yayındaki her dilde açıklama 150–160 karakter", () => {
    for (const kod of KALIP_SAYFALI_DILLER) {
      const paket = PAKETLER[`tr>${kod}`]!;
      const sayi = kalipSayfalari(paket, KALIP_ADRESLERI[kod]!).length;
      const ad = ({ en: "İngilizce", es: "İspanyolca" } as Record<string, string>)[kod]!;
      const m = kalipListesiMetni(ad, sayi);
      expect(m.aciklama.length, kod).toBeGreaterThanOrEqual(150);
      expect(m.aciklama.length, kod).toBeLessThanOrEqual(160);
    }
  });
});

describe("kalıp sayfası metni", () => {
  const sayfalar = kalipSayfalari(PAKET, adresleriGuncelle(PAKET).dosya);

  it("başlık ve açıklama şablonu; açıklama sınırı aşmaz", () => {
    const m = kalipSayfasiMetni(
      { ad: "İspanyolca" },
      sayfalar.find((s) => s.slug === "que")!,
    );
    expect(m.baslik).toBe("İspanyolca “¿Qué” kalıbı: örnek cümleler ve Türkçesi (A1, A2)");
    expect(m.seviyeler).toBe("Tohum (A1) ve Filiz (A2)");
    expect(m.cumleSayisi).toBe(16);
    expect(m.aciklama.length).toBeLessThanOrEqual(160);
    expect(m.aciklama).toMatch(/^“¿Qué” kalıbıyla 16 İspanyolca örnek cümle: .*w0 \(Ç0\)/);
    expect(m.aciklama).toMatch(/Tohum \(A1\) ve Filiz \(A2\) seviyeleri, ücretsiz alıştırma\.$/);
  });

  it(`${DIZIN_ESIGI}'dan az farklı cümle: dizine eklenmez`, () => {
    expect(
      kalipSayfasiMetni(
        { ad: "X" },
        sayfalar.find((s) => s.slug === "estoy")!,
      ).dizinle,
    ).toBe(false);
    expect(
      kalipSayfasiMetni(
        { ad: "X" },
        sayfalar.find((s) => s.slug === "hay")!,
      ).dizinle,
    ).toBe(true);
  });

  it("vurgu ve hareke başlıkta atılır, uzun kalıp kısalır", () => {
    expect(aramaBicimi("Э́то")).toBe("Это");
    expect(aramaBicimi("أَنَا")).toBe("أنا");
    expect(kisalt("If we had left the house ten minutes earlier, we wouldn't have")).toBe(
      "If we had left the house ten minutes …",
    );
  });

  it("liste seviye ve bölümlere göre; komşular aynı bölümden", () => {
    const liste = kalipListesi(PAKET, sayfalar);
    expect(liste[0]!.bolumler.map((b) => [b.ad, b.kaliplar.map((k) => k.slug)])).toEqual([
      ["Tanış", ["hay", "hay-soru"]],
      ["Sor", ["que"]],
    ]);
    const k = kalipKomsulari(PAKET, sayfalar, "hay");
    expect(k.bolum.map((x) => x.slug)).toEqual(["hay-soru"]);
    expect(k.onceki).toBeUndefined();
    expect(k.sonraki?.slug).toBe("hay-soru");
    expect(kalipKomsulari(PAKET, sayfalar, "que").sonraki?.slug).toBe("estoy");
  });
});
