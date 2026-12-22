import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { arayuzDili, arayuzDiliAyarla, tx, yerel } from "./dil";
import { EN } from "./en";

/** İngilizce arayüzü olan ekranlar (İngilizce → Türkçe kursunun öğrenme yolu). */
const DOSYALAR = [
  "Karsilama",
  "Uygulama",
  "Oyun",
  "Bugun",
  "BugunKartlari",
  "KelimeBahcem",
  "EkranKlavyesi",
  "Istatistik",
  "Rozetler",
];
const kok = resolve(import.meta.dirname, "../../app/app/_uyg");

/** Koddaki `tx("…")` metinleri (ilk argüman dizge sabiti olanlar). */
function sarilmisMetinler(): string[] {
  const set = new Set<string>();
  for (const d of DOSYALAR) {
    const kod = readFileSync(resolve(kok, `${d}.tsx`), "utf8");
    for (const m of kod.matchAll(/\btx\(\s*("(?:[^"\\]|\\.)*")/g)) set.add(JSON.parse(m[1]!) as string);
  }
  return [...set];
}
const yerTutucular = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

afterEach(() => arayuzDiliAyarla(undefined));

describe("arayüz dili", () => {
  it("Türkçe kullanıcıda metin aynen kalır", () => {
    arayuzDiliAyarla("tr");
    expect(arayuzDili()).toBe("tr");
    expect(tx("Bahçe")).toBe("Bahçe");
    expect(tx("Serin {seri} gün. Bugün bir yaprak aç, seri devam etsin.", { seri: 3 })).toBe(
      "Serin 3 gün. Bugün bir yaprak aç, seri devam etsin.",
    );
    expect(yerel()).toBe("tr-TR");
  });

  it("yalnız ana dili İngilizce olanda İngilizce", () => {
    for (const n of [undefined, "tr", "es", "de"]) {
      arayuzDiliAyarla(n);
      expect(tx("Bahçe")).toBe("Bahçe");
    }
    arayuzDiliAyarla("en");
    expect(tx("Bahçe")).toBe("Garden");
    expect(tx("Serin {seri} gün. Bugün bir yaprak aç, seri devam etsin.", { seri: 3 })).toBe(
      "Your streak is 3 days. Open a leaf today to keep it going.",
    );
    expect(yerel()).toBe("en-GB");
    // Sözlükte olmayan metin Türkçe kalır (boş görünmez).
    expect(tx("sözlükte olmayan")).toBe("sözlükte olmayan");
  });

  it("sarılmış her metnin İngilizcesi var, yer tutucular aynı", () => {
    const metinler = sarilmisMetinler();
    expect(metinler.length).toBeGreaterThan(400);
    const eksik = metinler.filter((m) => !(m in EN));
    expect(eksik).toEqual([]);
    for (const m of metinler) expect(yerTutucular(EN[m]!), m).toEqual(yerTutucular(m));
  });

  it("HTML varlığı (&apos;) metne girmez", () => {
    for (const [k, v] of Object.entries(EN)) {
      expect(k).not.toMatch(/&\w+;/);
      expect(v).not.toMatch(/&\w+;/);
    }
  });
});
