import { describe, expect, it } from "vitest";
import { EN } from "@/lib/arayuz/en";
import {
  disaridaMi,
  epostaAdaylari,
  epostaMetni,
  GERI_CAGIRMA_MESAJLARI,
  geriCagirmaListesi,
  grupBul,
  grupOzeti,
  pushAdaylari,
  pushGidebilirMi,
  siniriGectiMi,
  type GeriCagirmaKullanici,
} from "./geriCagirma";
import { tarihGun } from "./zaman";

const BUGUN = tarihGun("2026-12-26")!;
const k = (o: Partial<GeriCagirmaKullanici> & { uid: string }): GeriCagirmaKullanici => ({
  ad: null,
  eposta: `${o.uid}@ornek.com`,
  dogrulandi: true,
  rol: null,
  etiketler: [],
  kayitGun: BUGUN - 30,
  sonOgrenmeGun: null,
  yaprak: 0,
  enIleri: null,
  ...o,
});

describe("geri çağırma grupları", () => {
  it("ara gününe göre grup; yakında çalışan ve yeni kayıt yok", () => {
    expect(grupBul({ sonOgrenmeGun: BUGUN - 2, kayitGun: 0, yaprak: 5 }, BUGUN)).toBe(null);
    expect(grupBul({ sonOgrenmeGun: BUGUN - 3, kayitGun: 0, yaprak: 5 }, BUGUN)).toEqual({ grup: "g3", ara: 3 });
    expect(grupBul({ sonOgrenmeGun: BUGUN - 6, kayitGun: 0, yaprak: 5 }, BUGUN)?.grup).toBe("g3");
    expect(grupBul({ sonOgrenmeGun: BUGUN - 7, kayitGun: 0, yaprak: 5 }, BUGUN)?.grup).toBe("g7");
    expect(grupBul({ sonOgrenmeGun: BUGUN - 13, kayitGun: 0, yaprak: 5 }, BUGUN)?.grup).toBe("g7");
    expect(grupBul({ sonOgrenmeGun: BUGUN - 14, kayitGun: 0, yaprak: 5 }, BUGUN)?.grup).toBe("g14");
    expect(grupBul({ sonOgrenmeGun: null, kayitGun: BUGUN - 3, yaprak: 0 }, BUGUN)).toEqual({
      grup: "baslamadi",
      ara: 3,
    });
    expect(grupBul({ sonOgrenmeGun: null, kayitGun: BUGUN - 2, yaprak: 0 }, BUGUN)).toBe(null);
    expect(grupBul({ sonOgrenmeGun: null, kayitGun: null, yaprak: 0 }, BUGUN)).toBe(null);
  });

  it("yönetici, editör ve test etiketliler dışarıda", () => {
    expect(disaridaMi({ rol: "admin", etiketler: [] })).toBe(true);
    expect(disaridaMi({ rol: "editor", etiketler: [] })).toBe(true);
    expect(disaridaMi({ rol: null, etiketler: ["TEST"] })).toBe(true);
    expect(disaridaMi({ rol: null, etiketler: ["vip"] })).toBe(false);
  });

  it("14 gün sınırı push ve e-postanın yenisiyle; bugün akşam hatırlatması alana push gitmez", () => {
    expect(siniriGectiMi(undefined, BUGUN)).toBe(true);
    expect(siniriGectiMi({ g: "2026-12-13" }, BUGUN)).toBe(false);
    expect(siniriGectiMi({ g: "2026-12-12" }, BUGUN)).toBe(true);
    expect(siniriGectiMi({ g: "2026-12-01", e: "2026-12-20" }, BUGUN)).toBe(false);
    expect(pushGidebilirMi({ h: "2026-12-26" }, BUGUN)).toBe(false);
    expect(pushGidebilirMi({ h: "2026-12-25" }, BUGUN)).toBe(true);
  });

  it("liste: kanal, sınır, sıra ve sayılar", () => {
    const kullanicilar = [
      k({ uid: "a", sonOgrenmeGun: BUGUN - 4, yaprak: 10, enIleri: { seviye: 0, sira: 2, ad: "I can" } }),
      k({ uid: "b", sonOgrenmeGun: BUGUN - 5, yaprak: 3 }),
      k({ uid: "c", sonOgrenmeGun: BUGUN - 6, yaprak: 1, dogrulandi: false }),
      k({ uid: "d", sonOgrenmeGun: BUGUN - 3, yaprak: 2 }),
      k({ uid: "yonetici", sonOgrenmeGun: BUGUN - 4, yaprak: 1, rol: "admin" }),
      k({ uid: "yeni", sonOgrenmeGun: BUGUN, yaprak: 1 }),
    ];
    const satirlar = geriCagirmaListesi(kullanicilar, BUGUN, {
      pushAcik: new Set(["a", "b"]),
      epostaOnayli: new Set(["a", "c", "d"]),
      durum: new Map([["b", { g: "2026-12-20" }]]),
    });
    expect(satirlar.map((s) => s.uid)).toEqual(["c", "b", "a", "d"]);
    const a = satirlar.find((s) => s.uid === "a")!;
    expect(a).toMatchObject({ grup: "g3", ara: 4, kaldigi: "I can", kanal: { push: true, eposta: true }, uygun: true });
    expect(satirlar.find((s) => s.uid === "b")).toMatchObject({ uygun: false, sonGonderim: "2026-12-20" });
    // Doğrulanmamış adres e-posta kanalı sayılmaz.
    expect(satirlar.find((s) => s.uid === "c")!.kanal).toEqual({ push: false, eposta: false });
    expect(grupOzeti(satirlar, "g3")).toEqual({ toplam: 4, push: 1, eposta: 2, kanalsiz: 1, sinirda: 1 });
    expect(pushAdaylari(satirlar, "g3")).toEqual(["a"]);
    expect(epostaAdaylari(satirlar, "g3").map((s) => s.uid)).toEqual(["a", "d"]);
  });

  it("mesajların İngilizcesi var; e-postada ret satırı", () => {
    for (const m of Object.values(GERI_CAGIRMA_MESAJLARI)) {
      expect(EN[m.baslik]).toBeTruthy();
      expect(EN[m.govde]).toBeTruthy();
      expect(m.baslik.length).toBeLessThanOrEqual(60);
      expect(m.govde.length).toBeLessThanOrEqual(160);
    }
    expect(epostaMetni(GERI_CAGIRMA_MESAJLARI.g3)).toMatch(/geri alabilirsin/);
  });
});
