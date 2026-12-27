import { describe, expect, it } from "vitest";
import { seriKorumaKartiGorunsunMu, seriKorumaMesaji, seriTehlikesi } from "./seriKoruma";

const BUGUN = "2026-12-28";

describe("seri koruma", () => {
  it("bugün çalıştıysa ya da seri 3'ten kısaysa uyarı yok", () => {
    expect(seriTehlikesi({ n: 9, last: BUGUN }, BUGUN)).toBeNull();
    expect(seriTehlikesi({ n: 2, last: "2026-12-27" }, BUGUN)).toBeNull();
    expect(seriTehlikesi(undefined, BUGUN)).toBeNull();
  });

  it("dün çalıştı, dondurma hazır: bu geceyi dondurma kapatır", () => {
    expect(seriTehlikesi({ n: 7, last: "2026-12-27" }, BUGUN)).toEqual({ seri: 7, dondurmaKurtarir: true });
  });

  it("dün çalıştı, dondurma bu hafta kullanılmış: seri bu gece biter", () => {
    expect(seriTehlikesi({ n: 7, last: "2026-12-27", d: "2026-12-24" }, BUGUN)).toEqual({
      seri: 7,
      dondurmaKurtarir: false,
    });
  });

  it("dünü dondurma kapatıyor: bugün de kaçarsa seri biter", () => {
    expect(seriTehlikesi({ n: 5, last: "2026-12-26" }, BUGUN)).toEqual({ seri: 5, dondurmaKurtarir: false });
  });

  it("seri zaten bozulduysa uyarı yok", () => {
    expect(seriTehlikesi({ n: 12, last: "2026-12-20" }, BUGUN)).toBeNull();
  });

  it("metin yalan söylemez; İngilizcesi var", () => {
    expect(seriKorumaMesaji({ seri: 7, dondurmaKurtarir: false }).baslik).toBe("💧 7 günlük serin bu gece bitiyor");
    expect(seriKorumaMesaji({ seri: 7, dondurmaKurtarir: true }).govde).toContain("dondurma kapatır");
    expect(seriKorumaMesaji({ seri: 7, dondurmaKurtarir: false }, "en").baslik).toBe(
      "💧 Your 7-day streak ends tonight",
    );
    expect(seriKorumaMesaji({ seri: 7, dondurmaKurtarir: true }, "en").govde).toMatch(/^🧊 Streak freeze/);
  });

  it("kart yalnız 18:00'den sonra", () => {
    const t = { seri: 4, dondurmaKurtarir: false };
    expect(seriKorumaKartiGorunsunMu(t, 17)).toBe(false);
    expect(seriKorumaKartiGorunsunMu(t, 18)).toBe(true);
    expect(seriKorumaKartiGorunsunMu(null, 22)).toBe(false);
  });
});
