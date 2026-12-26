import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { arayuzDili, arayuzDiliAyarla, tx, yerel } from "./dil";
import { EN } from "./en";
import { AVATARLAR } from "@/lib/lig/avatarlar";
import { ROZETLER } from "@/lib/rozet/rozet";
import { YENILIKLER, yenilikListesi } from "@/lib/yenilik/yenilikler";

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
  "Lig",
  "BildirimKarti",
  "BildirimOnerisi",
  "Yenilikler",
  "PaylasDugmesi",
].map((d) => `app/app/_uyg/${d}.tsx`);
/** `tx` kullanan saf modüller. */
const MODULLER = ["lib/rozet/ozet.ts", "lib/paylasim/kart.ts"];
const kok = resolve(import.meta.dirname, "../..");

/** Koddaki `tx("…")` metinleri (ilk argüman dizge sabiti olanlar). */
function sarilmisMetinler(): string[] {
  const set = new Set<string>();
  for (const d of [...DOSYALAR, ...MODULLER]) {
    const kod = readFileSync(resolve(kok, d), "utf8");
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

describe("İngilizce arayüzde gösterilen veri metinleri", () => {
  it("her rozetin adı, açıklaması, kuralı, grubu ve kademeleri İngilizce", () => {
    const eksik: string[] = [];
    for (const b of ROZETLER) {
      for (const s of [b.name, b.desc, b.ruleText, b.group, b.tierLabel, ...(b.stages ?? []).map((k) => k.title)])
        if (!(s in EN)) eksik.push(`${b.id}: ${s}`);
    }
    expect(eksik).toEqual([]);
  });

  it("avatar adları ve açıklamaları İngilizce", () => {
    expect(AVATARLAR.flatMap((a) => [a.ad, a.aciklama]).filter((s) => !(s in EN))).toEqual([]);
  });

  it("İngilizcede yalnız İngilizce metni olan duyurular", () => {
    expect(yenilikListesi("tr")).toHaveLength(YENILIKLER.length);
    for (const y of yenilikListesi("en")) expect(YENILIKLER.find((x) => x.id === y.id)?.en?.baslik).toBe(y.baslik);
  });
});
