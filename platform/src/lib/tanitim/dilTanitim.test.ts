import { describe, expect, it } from "vitest";
import { PAKETLER } from "@/lib/icerik/paketler";
import { dilSayfasiMetni, hazirDiller } from "./diller";
import { DIL_TANITIMI } from "./dilTanitim";

const diller = hazirDiller(PAKETLER);

describe("dile özgü tanıtım metinleri", () => {
  it("yayındaki her dilin girişi, kolay/zor yanları ve en az 3 dile özgü sorusu var", () => {
    for (const d of diller) {
      const t = DIL_TANITIMI[d.kod];
      expect(t, d.kod).toBeDefined();
      expect(t!.giris).toContain(d.ad);
      expect(t!.kolay.length).toBeGreaterThanOrEqual(2);
      expect(t!.zor.length).toBeGreaterThanOrEqual(2);
      expect(t!.sss.length).toBeGreaterThanOrEqual(3);
      expect(t!.sinavlar.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("metinler diller arasında tekrar etmez (şablon kopyası değil)", () => {
    const gorulen = new Map<string, string>();
    for (const d of diller) {
      const t = DIL_TANITIMI[d.kod]!;
      for (const x of [t.giris, ...t.kolay, ...t.zor, ...t.sss.map((q) => q.s)]) {
        expect(gorulen.get(x), `${d.kod}: "${x}"`).toBeUndefined();
        gorulen.set(x, d.kod);
      }
    }
  });

  it("dil sayfasının SSS'si dile özgü sorularla başlar, soru tekrar etmez", () => {
    for (const d of diller) {
      const m = dilSayfasiMetni(d, PAKETLER[`tr>${d.kod}`]!);
      expect(m.sss[0]).toEqual(DIL_TANITIMI[d.kod]!.sss[0]);
      expect(new Set(m.sss.map((q) => q.s)).size).toBe(m.sss.length);
    }
  });

  it("doğrulanamayan iddia yok", () => {
    const hepsi = JSON.stringify(DIL_TANITIMI).toLocaleLowerCase("tr");
    for (const yasak of ["en iyi", "milyon", "kullanıcı", "garanti", "çıkmış soru"]) expect(hepsi).not.toContain(yasak);
  });
});
