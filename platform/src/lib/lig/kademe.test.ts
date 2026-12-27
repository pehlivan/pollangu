import { describe, expect, it } from "vitest";
import {
  grupAnahtari,
  grupDuzeni,
  grupDuzeniCoz,
  haftaGecisi,
  kademeDurumu,
  kademeKaydiCoz,
  oncekiKademe,
  yukselenSayisi,
  degisimYonu,
  TEK_LIG_ESIGI,
  type Kademe,
  type KademeKisisi,
} from "./kademe";

const H = 20450; // bir pazartesi (gün no)
const kisiler = (n: number, kademe: Kademe = "papatya") => Array.from({ length: n }, () => kademe);

describe("grup düzeni", () => {
  it("az kişiyle tek lig, yükselme/düşme yok", () => {
    const d = grupDuzeni(kisiler(TEK_LIG_ESIGI - 1));
    expect(d.tek).toBe(true);
    expect(grupAnahtari(d, "gul", "x", H)).toBe("tek");
    const o = Array.from({ length: 12 }, (_, i) => ({ uid: `u${i}`, kademe: "papatya" as Kademe, deger: 100 - i }));
    expect(haftaGecisi(o, d, H).size).toBe(0);
  });

  it("kalabalık kademe 12'şerlik gruplara bölünür, az kişili kademe üsttekiyle birleşir", () => {
    const d = grupDuzeni([...kisiler(36), ...kisiler(3, "lale"), ...kisiler(5, "gul"), ...kisiler(12, "orkide")]);
    expect(d.tek).toBe(false);
    expect(d.grupSayisi.papatya).toBe(3);
    expect(d.kume.lale).toBe("lale");
    expect(d.kume.gul).toBe("lale"); // 3 + 5 = 8 ≥ 6
    expect(d.kume.orkide).toBe("orkide");
    expect(d.kume.lotus).toBe("orkide"); // boş en üst, aşağı katılır
  });

  it("grup hafta içinde sabittir: aynı uid ve hafta hep aynı grup", () => {
    const d = grupDuzeni(kisiler(60));
    const g = grupAnahtari(d, "papatya", "abc", H);
    expect(grupAnahtari(d, "papatya", "abc", H)).toBe(g);
    expect(g).toMatch(/^papatya#[0-4]$/);
  });

  it("kayıtlı düzen geri okunur", () => {
    const d = grupDuzeni([...kisiler(30), ...kisiler(10, "lale")]);
    expect(grupDuzeniCoz(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(grupDuzeniCoz({ tek: "x" })).toBeUndefined();
  });
});

describe("haftalık geçiş", () => {
  it("ilk 3 çıkar, son 3 iner; Papatya'dan inilmez", () => {
    const d = grupDuzeni([...kisiler(14, "lale"), ...kisiler(10)]);
    const lale = Array.from({ length: 14 }, (_, i) => ({ uid: `l${i}`, kademe: "lale" as Kademe, deger: 200 - i }));
    const g = haftaGecisi(lale, d, H);
    expect([...g.entries()].filter(([, k]) => k === "gul").map(([u]) => u)).toEqual(["l0", "l1", "l2"]);
    expect([...g.entries()].filter(([, k]) => k === "papatya").map(([u]) => u)).toEqual(["l11", "l12", "l13"]);
    const papatya = Array.from({ length: 10 }, (_, i) => ({
      uid: `p${i}`,
      kademe: "papatya" as Kademe,
      deger: 50 - i,
    }));
    const g2 = haftaGecisi(papatya, d, H);
    expect([...g2.values()]).toEqual(["lale", "lale", "lale"]);
  });

  it("küçük grupta yükselen ve düşen çakışmaz", () => {
    expect(yukselenSayisi(12)).toBe(3);
    expect(yukselenSayisi(5)).toBe(2);
    expect(yukselenSayisi(3)).toBe(1);
    expect(yukselenSayisi(2)).toBe(0);
  });
});

describe("kademe kaydı ve durum", () => {
  it("kayıt çözülür; önceki kademe geçiş haftasına göre", () => {
    const k = kademeKaydiCoz({ k: "gul", o: "lale", h: H });
    expect(k).toEqual({ k: "gul", o: "lale", h: H });
    expect(kademeKaydiCoz({ k: "x", h: H })).toBeUndefined();
    expect(oncekiKademe(k, H)).toBe("lale");
    expect(oncekiKademe(k, H + 7)).toBe("gul");
    expect(oncekiKademe(undefined, H)).toBe("papatya");
    expect(degisimYonu("lale", "gul")).toBe("yukseldi");
    expect(degisimYonu("gul", "lale")).toBe("dustu");
    expect(degisimYonu("gul", "gul")).toBeNull();
  });

  const kalabalik: KademeKisisi[] = Array.from({ length: 24 }, (_, i) => ({
    uid: `u${String(i).padStart(2, "0")}`,
    xpGecen: 240 - i * 10,
    xpBu: 0,
  }));

  it("geçen haftanın düzeni yoksa (ilk hafta) geçiş yapılmaz, bu haftanın düzeni kurulur", () => {
    const d = kademeDurumu(kalabalik, H, undefined, undefined);
    expect(d.gecis.size).toBe(0);
    expect(d.yazilacak).toEqual([]);
    expect(d.duzen.tek).toBe(false);
    expect(d.kademe("u00")).toBe("papatya");
  });

  it("geçiş yazılır ve tekrar hesaplanınca aynı sonuç çıkar (yazılmış kayıtla)", () => {
    const gecenDuzen = grupDuzeni(kisiler(24));
    const d1 = kademeDurumu(kalabalik, H, gecenDuzen, undefined);
    expect(d1.kademe("u00")).toBe("lale");
    expect(d1.kademe("u23")).toBe("papatya");
    expect(d1.yazilacak.find((y) => y.uid === "u00")?.kayit).toEqual({ k: "lale", o: "papatya", h: H });
    // Kayıtlar yazıldıktan sonra: aynı kademeler, yeniden yazılacak bir şey yok.
    const yazili = kalabalik.map((k) => ({ ...k, kayit: d1.yazilacak.find((y) => y.uid === k.uid)?.kayit }));
    const d2 = kademeDurumu(yazili, H, gecenDuzen, d1.duzen);
    expect(d2.yazilacak).toEqual([]);
    for (const k of kalabalik) expect(d2.kademe(k.uid)).toBe(d1.kademe(k.uid));
    expect(d2.oncekiKademe("u00")).toBe("papatya");
  });
});
