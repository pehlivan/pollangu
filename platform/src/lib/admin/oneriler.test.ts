import { describe, expect, it } from "vitest";
import { bugunOnerileri, type OneriGirdisi } from "./oneriler";

const bos: OneriGirdisi = {
  geriCagirma: { baslamadi: 0, g3: 0, g7: 0, g14: 0 },
  kayit: { son7: 10, onceki7: 10 },
  sorunluCicek: 0,
  zayifBeceri: null,
};

describe("Bugün ne yapmalı önerileri", () => {
  it("sorun yoksa öneri yok", () => {
    expect(bugunOnerileri(bos)).toEqual([]);
  });

  it("geri çağırma: 3–13 gün arası kişiler, önce g3 sekmesi", () => {
    const [o] = bugunOnerileri({ ...bos, geriCagirma: { baslamadi: 0, g3: 2, g7: 3, g14: 9 } });
    expect(o).toMatchObject({ baslik: "5 kişi 3–13 gündür çalışmıyor", bag: "/admin/geri-cagirma?grup=g3" });
    expect(bugunOnerileri({ ...bos, geriCagirma: { baslamadi: 0, g3: 0, g7: 1, g14: 0 } })[0]!.bag).toBe(
      "/admin/geri-cagirma?grup=g7",
    );
  });

  it("14+ gün tek başına öneri doğurmaz; bildirim verisi okunamadıysa geri çağırma önerisi yok", () => {
    expect(bugunOnerileri({ ...bos, geriCagirma: { baslamadi: 0, g3: 0, g7: 0, g14: 5 } })).toEqual([]);
    expect(bugunOnerileri({ ...bos, geriCagirma: null })).toEqual([]);
  });

  it("kayıt düşüşü: önceki hafta en az 5 kayıt ve %30 düşüş", () => {
    expect(bugunOnerileri({ ...bos, kayit: { son7: 7, onceki7: 10 } })[0]!.baslik).toBe("Yeni kayıt %30 düştü");
    expect(bugunOnerileri({ ...bos, kayit: { son7: 8, onceki7: 10 } })).toEqual([]);
    expect(bugunOnerileri({ ...bos, kayit: { son7: 0, onceki7: 4 } })).toEqual([]);
  });

  it("zayıf beceri: en az 20 deneme ve %60 altı", () => {
    expect(bugunOnerileri({ ...bos, zayifBeceri: { ad: "Konuşma", basari: 0.5, deneme: 40 } })[0]!.baslik).toBe(
      "Konuşma başarısı %50",
    );
    expect(bugunOnerileri({ ...bos, zayifBeceri: { ad: "Konuşma", basari: 0.5, deneme: 19 } })).toEqual([]);
    expect(bugunOnerileri({ ...bos, zayifBeceri: { ad: "Konuşma", basari: 0.6, deneme: 40 } })).toEqual([]);
  });

  it("en fazla 3 öneri, öncelik sırasıyla", () => {
    const o = bugunOnerileri({
      geriCagirma: { baslamadi: 4, g3: 1, g7: 0, g14: 0 },
      kayit: { son7: 1, onceki7: 10 },
      sorunluCicek: 2,
      zayifBeceri: { ad: "Yazma", basari: 0.3, deneme: 50 },
    });
    expect(o.map((x) => x.simge)).toEqual(["🪃", "📉", "🌱"]);
  });
});
