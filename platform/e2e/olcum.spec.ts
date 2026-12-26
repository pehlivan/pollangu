import { expect, test } from "@playwright/test";

// Huni sayacı: olaylar tarayıcıdan /api/olay'a gider (bkz. lib/olcum). Burada sendBeacon
// yakalanıp gövdeler sayfada toplanır; kişisel veri taşımadıkları da denetlenir.
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    localStorage.setItem(
      "pl-orman-gizle",
      JSON.stringify(["tr-en", "tr-es", "tr-de", "tr-fr", "tr-it", "tr-ar", "tr-ru", "en-tr"]),
    );
    localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
    const w = window as unknown as { __olaylar: string[] };
    w.__olaylar = [];
    navigator.sendBeacon = (url, veri) => {
      if (String(url).endsWith("/api/olay") && veri instanceof Blob) void veri.text().then((t) => w.__olaylar.push(t));
      return true;
    };
  });
});

const olaylar = (page: import("@playwright/test").Page) =>
  page.evaluate(() => (window as unknown as { __olaylar: string[] }).__olaylar.map((t) => JSON.parse(t)));

test("ölçüm: ilk ziyaretin UTM'i saklanır; dil seçimi ve ilk çiçek bir kez sayılır", async ({ page }) => {
  await page.goto("/?utm_source=Instagram&utm_medium=reel&utm_campaign=yds_ocak&fbclid=abc");
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("pl-kaynak")))
    .toBe(JSON.stringify({ s: "instagram", m: "reel", c: "yds_ocak" }));
  // Sonraki ziyaret ilk kaynağı değiştirmez.
  await page.goto("/?utm_source=baska");
  await page.goto("/app");
  expect(await page.evaluate(() => localStorage.getItem("pl-kaynak"))).toContain("instagram");

  await page.getByRole("button", { name: "Misafir olarak keşfet" }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect
    .poll(() => olaylar(page))
    .toEqual([
      // Huni adımları ilk ziyaretin utm_source'unu da taşır.
      { ad: "dil_secti", deger: "en", k: "instagram" },
      { ad: "ilk_cicek_basladi", deger: "en", k: "instagram" },
    ]);
  const durum = JSON.parse((await page.evaluate(() => localStorage.getItem("pl-olcum")))!);
  // Dil seçimi ve ilk çiçek cihaz + dil başına bir kez.
  expect(durum.b).toEqual(["dil_secti:en", "ilk_cicek_basladi:en"]);
  // İlk gözlemde çiçek tabanı kaydedilir (0), eski çiçekler sayılmaz.
  expect(durum.c).toEqual({ en: 0 });
});

test("ölçüm: sunucu bozuk ve bilinmeyen olayı sessizce geçer", async ({ request }) => {
  for (const data of [{ ad: "kayit_oldu", deger: "yok" }, { ad: "baska" }, "x".repeat(400)]) {
    const r = await request.post("/api/olay", { data });
    expect(r.status()).toBe(204);
  }
});
