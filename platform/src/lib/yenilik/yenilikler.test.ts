import { describe, expect, it } from "vitest";
import { duzMetin, sonYenilik, YENILIKLER, yenilikGosterilsinMi } from "./yenilikler";

describe("yenilikler", () => {
  it("kimlikler tarih biçiminde, benzersiz ve yeniden eskiye sıralı", () => {
    const idler = YENILIKLER.map((y) => y.id);
    expect(new Set(idler).size).toBe(idler.length);
    for (const id of idler) expect(id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect([...idler].sort().reverse()).toEqual(idler);
  });

  it("her duyurunun kısa özeti ve maddesi var (bildirim sınırları)", () => {
    for (const y of YENILIKLER) {
      expect(y.maddeler.length).toBeGreaterThan(0);
      expect(y.ozet.length).toBeLessThanOrEqual(120);
      expect(y.baslik.length).toBeLessThanOrEqual(60);
    }
  });

  it("son duyuru görülmediyse ve kullanıcı daha önce çalıştıysa gösterilir", () => {
    const son = sonYenilik()!;
    expect(yenilikGosterilsinMi(null, true)).toBe(true);
    expect(yenilikGosterilsinMi("2000-01-01", true)).toBe(true);
    expect(yenilikGosterilsinMi(son.id, true)).toBe(false);
    expect(yenilikGosterilsinMi("9999-12-31", true)).toBe(false);
    expect(yenilikGosterilsinMi(null, false)).toBe(false);
    expect(yenilikGosterilsinMi(null, true, [])).toBe(false);
  });

  it("düz metin başlık ve tüm maddeleri içerir", () => {
    const y = sonYenilik()!;
    const m = duzMetin(y);
    expect(m.startsWith(y.baslik)).toBe(true);
    for (const x of y.maddeler) expect(m).toContain(x.baslik);
  });
});
