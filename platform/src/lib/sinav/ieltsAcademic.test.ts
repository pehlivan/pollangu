import { describe, expect, it } from "vitest";
import dosyalar from "../../../icerik/ielts/ielts-academic-dosyalar.json";
import notlar from "../../../icerik/ielts/ielts-academic-notlar.json";
import program from "../../../icerik/ielts/ielts-academic-program.json";
import { tamCumle } from "@/lib/icerik/yardimci";
import { ieltsNorm, tamamlamaDenetle } from "./ielts";
import {
  akademikDenetle,
  akademikDogrula,
  akademikSeviyesi,
  dosyaTuruSecenekleri,
  flowerDosyasi,
  grafikteOlmayanSayilar,
  gruptakiSorular,
  paragrafSecenekleri,
  secenekCoz,
  soruSecenekleri,
  task1deKullanilmaz,
  yaziliMi,
  yazEtiketi,
} from "./ieltsAcademic";

const v = akademikDogrula(dosyalar, notlar, program);
const kopya = () => JSON.parse(JSON.stringify(dosyalar)) as typeof dosyalar;

describe("IELTS Academic verisi", () => {
  it("10 Dosya, 30 Flower, 240 farklı cümle, 30 not, 70 Oku + 60 Dinle sorusu", () => {
    expect(v.dosyalar).toHaveLength(10);
    const fl = v.dosyalar.flatMap((d) => d.flowers);
    expect(fl).toHaveLength(30);
    expect(new Set(fl.flatMap((f) => f.yapraklar.map((y) => y.tam))).size).toBe(240);
    expect(v.notlar.size).toBe(30);
    expect(v.dosyalar.flatMap((d) => gruptakiSorular(d.oku.soru_gruplari))).toHaveLength(70);
    expect(v.dosyalar.flatMap((d) => gruptakiSorular(d.dinle.soru_gruplari))).toHaveLength(60);
    expect(v.program.filter((p) => p.ilk_surum)).toHaveLength(10);
  });

  it("11 okuma soru türünün hepsi ve dinlemede eşleştirme var", () => {
    const oku = new Set(v.dosyalar.flatMap((d) => d.oku.soru_gruplari.map((g) => g.tip)));
    expect([...oku].sort()).toEqual(
      [
        "baslik",
        "coktan_secmeli",
        "cumle_sonu",
        "eslestirme_bilgi",
        "eslestirme_ozellik",
        "kisa_cevap",
        "ozet",
        "sema",
        "tamamlama",
        "tfng",
        "yng",
      ].sort(),
    );
    expect(v.dosyalar.some((d) => d.dinle.soru_gruplari.some((g) => g.tip === "eslestirme"))).toBe(true);
  });

  it("Task 1 Dosyaları (1, 3, 5, 7, 8) grafikli ve Grafik Turu; öbürleri Paragraf Turu", () => {
    const t1 = v.dosyalar.filter((d) => d.gorev.yaz.task === 1).map((d) => d.no);
    expect(t1).toEqual([1, 3, 5, 7, 8]);
    expect(v.dosyalar.map((d) => d.gorev.yaz.grafik?.tur ?? null)).toEqual([
      "line",
      null,
      "process",
      null,
      "bar",
      null,
      "table",
      "pie",
      null,
      null,
    ]);
    for (const d of v.dosyalar) expect(d.dosya_turu.ad).toBe(d.gorev.yaz.task === 1 ? "Grafik Turu" : "Paragraf Turu");
    expect(yazEtiketi(v.dosyalar[0]!)).toBe("Task 1 · çizgi grafik");
    expect(yazEtiketi(v.dosyalar[1]!)).toBe("Task 2 · deneme");
  });

  it("grafik verisi tutarlı: seri uzunlukları x ile aynı, pasta toplamları 100, tablo toplamları doğru", () => {
    for (const d of v.dosyalar) {
      const g = d.gorev.yaz.grafik;
      if (!g) continue;
      if (g.tur === "line") for (const [, s] of g.seriler) expect(s).toHaveLength(g.x.length);
      if (g.tur === "bar") for (const [, s] of g.seriler) expect(s).toHaveLength(g.x.length);
      if (g.tur === "pie") for (const [, dl] of g.grafikler) expect(dl.reduce((t, [, y]) => t + y, 0)).toBe(100);
      if (g.tur === "table") {
        const toplam = g.satirlar.find(([a]) => a === "Total")!;
        const obur = g.satirlar.filter(([a]) => a !== "Total");
        toplam.slice(1).forEach((t, j) => expect(obur.reduce((s, r) => s + (r[j + 1] as number), 0)).toBe(t));
      }
    }
  });

  it("seviye: tam cümle hazır, grup Dosya N, not kuralı", () => {
    const sv = akademikSeviyesi(v);
    expect(sv.kaliplar).toHaveLength(30);
    expect(sv.kaliplar[0]!.grup).toBe("Dosya 1");
    expect(tamCumle(sv.kaliplar[0]!, sv.kaliplar[0]!.ogeler[0]!)).toBe(v.dosyalar[0]!.flowers[0]!.yapraklar[0]!.tam);
    expect(sv.kaliplar[0]!.not).toBe(v.notlar.get(1)!.kural);
    expect(flowerDosyasi(1)).toBe(1);
    expect(flowerDosyasi(30)).toBe(10);
  });

  it("yazılı cevaplar kelime sınırına uyar ve Dinle cevabı konuşma metninde geçer", () => {
    for (const d of v.dosyalar) {
      for (const { g, q } of gruptakiSorular([...d.oku.soru_gruplari, ...d.dinle.soru_gruplari])) {
        if (!yaziliMi(g.tip)) continue;
        for (const k of q.kabul!) expect(akademikDenetle(g, q, k).dogru, `${d.no} ${q.soru} ${k}`).toBe(true);
      }
      const dinleMetni = ieltsNorm(
        d.dinle.metin
          .map((x) => x.satir)
          .join(" ")
          .replace(/[.,!?;:]/g, " "),
      );
      for (const { g, q } of gruptakiSorular(d.dinle.soru_gruplari))
        if (yaziliMi(g.tip)) expect(dinleMetni, `Dosya ${d.no}: ${q.dogru}`).toContain(ieltsNorm(q.dogru));
    }
  });

  it("bozuk veri: eksik soru, olmayan doğru, grafiksiz Task 1 reddedilir", () => {
    const a = kopya();
    a.dosyalar[0]!.oku.soru_gruplari[0]!.sorular.pop();
    expect(() => akademikDogrula(a, notlar, program)).toThrow(/Oku/);
    const b = kopya();
    b.dosyalar[0]!.oku.soru_gruplari[1]!.sorular[0]!.dogru = "MAYBE";
    expect(() => akademikDogrula(b, notlar, program)).toThrow(/seçeneklerde yok/);
    const c = kopya();
    delete (c.dosyalar[0]!.gorev.yaz as { grafik?: unknown }).grafik;
    expect(() => akademikDogrula(c, notlar, program)).toThrow(/grafik/);
  });
});

describe("Academic seçenekleri", () => {
  it("harf, Roma rakamı, adlı harf ve düz değer", () => {
    expect(secenekCoz("A) cheaper tickets")).toEqual({ deger: "A", etiket: "A) cheaper tickets" });
    expect(secenekCoz("B. researchers").deger).toBe("B");
    expect(secenekCoz("ii. The hidden costs").deger).toBe("ii");
    expect(secenekCoz("M (Maya)")).toEqual({ deger: "M", etiket: "M · Maya" });
    expect(secenekCoz("NOT GIVEN").deger).toBe("NOT GIVEN");
    const d = v.dosyalar[0]!;
    const g = d.oku.soru_gruplari[0]!;
    expect(soruSecenekleri(g, g.sorular[0]!).map((s) => s.deger)).toEqual(["i", "ii", "iii", "iv", "v", "vi"]);
  });

  it("Paragraf Turu seçenekleri talimattan; Grafik Turu Doğru/Yanlış", () => {
    expect(paragrafSecenekleri("Vızı ... görevini seçer: Giriş, Neden, Örnek, Karşı görüş, Sonuç.")).toEqual([
      "Giriş",
      "Neden",
      "Örnek",
      "Karşı görüş",
      "Sonuç",
    ]);
    expect(dosyaTuruSecenekleri(v.dosyalar[0]!)).toEqual(["Doğru", "Yanlış"]);
    expect(dosyaTuruSecenekleri(v.dosyalar[1]!)).toContain("Karşı görüş");
  });

  it("Task 1'de kullanılmayan kalıp", () => {
    expect(task1deKullanilmaz(v.notlar.get(1)!.kural)).toBe(true);
    expect(task1deKullanilmaz(v.notlar.get(2)!.kural)).toBe(false);
  });
});

describe("Academic cevap kontrolü", () => {
  const t = (dogru: string, kabul: string[], girilen: string, kelime = 2, sayi = true) =>
    tamamlamaDenetle({ soru: "______", dogru, kabul, kelime_siniri: { kelime, sayi } }, girilen).durum;

  it("sayı yazıyla ve rakamla", () => {
    expect(t("15", ["15"], "fifteen")).toBe("dogru");
    expect(t("15", ["15"], "15")).toBe("dogru");
    expect(ieltsNorm("ninety")).toBe("90");
    expect(ieltsNorm("twenty-one")).toBe("21");
  });

  it("sıra sayısı: 19th = 19 = nineteenth", () => {
    for (const x of ["19th", "19", "nineteenth"]) expect(t("19th", ["19th"], x, 2), x).toBe("dogru");
    expect(ieltsNorm("twenty-first")).toBe("21");
    expect(ieltsNorm("the 22nd of February")).toBe(ieltsNorm("February 22"));
  });

  it("yüzde: 35% = 35 percent = 35 per cent", () => {
    for (const x of ["35%", "35 %", "35 percent", "35 per cent", "thirty-five percent"])
      expect(t("35%", ["35%"], x, 1), x).toBe("dogru");
  });

  it("tekil/çoğul: gutter ≠ gutters (neredeyse doğru)", () => {
    expect(t("gutters", ["gutters"], "gutter", 1, false)).toBe("neredeyse");
  });

  it("kelime sınırı: Dosya 1 özet (6)", () => {
    const g = v.dosyalar[0]!.oku.soru_gruplari.find((x) => x.tip === "ozet")!;
    const q = g.sorular.find((x) => x.soru === "(6)")!;
    expect(akademikDenetle(g, q, "sleeping cars").dogru).toBe(true);
    const s = akademikDenetle(g, q, "a shortage of carriages").tamamlama!;
    expect(s.durum).toBe("sinir");
  });
});

describe("Task 1 rakam kontrolü", () => {
  const cizgi = v.dosyalar[0]!.gorev.yaz.grafik!;
  it("Dosya 1: 310,000 doğru, 125,000 uyarı, about 300,000 tolerans içinde", () => {
    expect(grafikteOlmayanSayilar("It reached 310,000 in 2026.", cizgi)).toEqual([]);
    expect(grafikteOlmayanSayilar("It reached 310 000 passengers.", cizgi)).toEqual([]);
    expect(grafikteOlmayanSayilar("It carried 125,000 people.", cizgi)).toEqual(["125,000"]);
    expect(grafikteOlmayanSayilar("It carried about 300,000 people.", cizgi)).toEqual([]);
    expect(grafikteOlmayanSayilar("It carried 300,000 people.", cizgi)).toEqual(["300,000"]);
  });
  it("yıllar, farklar ve katlar sayılmaz", () => {
    expect(grafikteOlmayanSayilar("Between 2016 and 2026 it rose by 190,000, 2.5 times more.", cizgi)).toEqual([]);
  });
  it("yüzde (pasta) ve süreçte kontrol yok", () => {
    const pasta = v.dosyalar[7]!.gorev.yaz.grafik!;
    expect(grafikteOlmayanSayilar("Groundwater rose from 30% to 35 percent.", pasta)).toEqual([]);
    expect(grafikteOlmayanSayilar("Recycled water was 12%.", pasta)).toEqual(["12"]);
    expect(grafikteOlmayanSayilar("It has 99 steps.", v.dosyalar[2]!.gorev.yaz.grafik)).toEqual([]);
  });
});
