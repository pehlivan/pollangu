import { describe, expect, it } from "vitest";
import {
  EPOSTA_IZNI_GECMISI,
  EPOSTA_IZNI_METNI,
  duyuruAlicilari,
  epostaSorusuGosterilsinMi,
  izinCoz,
  izinYazimi,
  zamanMs,
} from "./izin";

describe("e-posta duyuru onayı", () => {
  it("belge yoksa ya da bozuksa onay yok (varsayılan kapalı)", () => {
    expect(izinCoz(undefined)).toEqual({ acik: false, onay: null, geriAlma: null });
    expect(izinCoz({ o: "true" }).acik).toBe(false);
    expect(izinCoz({ o: 1 }).acik).toBe(false);
  });

  it("onay ve geri alma zamanları okunur", () => {
    const t = { toMillis: () => 1_700_000_000_000 };
    expect(izinCoz({ o: true, a: t })).toEqual({ acik: true, onay: 1_700_000_000_000, geriAlma: null });
    expect(zamanMs(new Date(5))).toBe(5);
    expect(zamanMs("dün")).toBeNull();
  });

  it("onay verince yalnız a, geri alınca yalnız g yazılır", () => {
    expect(izinYazimi(true, "ZAMAN")).toEqual({ o: true, a: "ZAMAN" });
    expect(izinYazimi(false, "ZAMAN")).toEqual({ o: false, g: "ZAMAN" });
  });

  it("duyuru yalnız doğrulanmış adresi olan ve onay verenlere", () => {
    const k = [
      { uid: "a", eposta: "a@ornek.test", dogrulandi: true },
      { uid: "b", eposta: "b@ornek.test", dogrulandi: true },
      { uid: "c", eposta: "c@ornek.test", dogrulandi: false },
      { uid: "d", eposta: null, dogrulandi: true },
    ];
    expect(duyuruAlicilari(k, new Set(["a", "c", "d"]))).toEqual(["a@ornek.test"]);
    expect(duyuruAlicilari(k, new Set())).toEqual([]);
  });
});

describe("uygulama içi e-posta sorusu", () => {
  const yok = { acik: false, onay: null, geriAlma: null };
  it("yalnız girişli, çiçek açmış, sorulmamış ve hiç kararı olmayana", () => {
    expect(epostaSorusuGosterilsinMi({ girisli: true, cicekActi: true, soruldu: false, karar: yok })).toBe(true);
    expect(epostaSorusuGosterilsinMi({ girisli: false, cicekActi: true, soruldu: false, karar: yok })).toBe(false);
    expect(epostaSorusuGosterilsinMi({ girisli: true, cicekActi: false, soruldu: false, karar: yok })).toBe(false);
    expect(epostaSorusuGosterilsinMi({ girisli: true, cicekActi: true, soruldu: true, karar: yok })).toBe(false);
    expect(epostaSorusuGosterilsinMi({ girisli: true, cicekActi: true, soruldu: false, karar: null })).toBe(false);
  });
  it("onay vermiş ya da geri almış kişiye bir daha sorulmaz", () => {
    const k = (acik: boolean, onay: number | null, geriAlma: number | null) =>
      epostaSorusuGosterilsinMi({ girisli: true, cicekActi: true, soruldu: false, karar: { acik, onay, geriAlma } });
    expect(k(true, 1, null)).toBe(false);
    expect(k(false, 1, 2)).toBe(false);
    expect(k(false, null, 2)).toBe(false);
  });
  it("onay metni geçmişte kayıtlı", () => {
    expect(EPOSTA_IZNI_GECMISI.at(-1)!.metin).toBe(EPOSTA_IZNI_METNI);
  });
});
