import { expect, test } from "@playwright/test";

test("İngilizce kalıp sayfası: cümleler, lang, canonical, JSON-LD, komşular", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/ingilizce/kaliplar/i-am");
  await expect(page).toHaveTitle("İngilizce “I am” kalıbı: örnek cümleler ve Türkçesi (A1) · Pollangu");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("İngilizce “I am” kalıbı");
  const cumleler = page.locator(".ornek-yapraklar li");
  await expect(cumleler).toHaveCount(8);
  await expect(cumleler.first().locator("b")).toHaveAttribute("lang", "en");
  await expect(cumleler.first()).toContainText("I am a student");
  await expect(cumleler.first()).toContainText("Ben bir öğrenciyim");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://pollangu.com/ingilizce/kaliplar/i-am",
  );
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(ld["@graph"].map((x: { "@type": string }) => x["@type"])).toEqual(["LearningResource", "BreadcrumbList"]);
  await expect(page.getByRole("link", { name: "Bu çiçekle başla" })).toHaveAttribute("href", "/app?dil=en");
  // Aynı bölümden bir kalıba geçilir.
  await page.getByRole("link", { name: "I am not", exact: true }).first().click();
  await expect(page).toHaveURL(/\/ingilizce\/kaliplar\/i-am-not$/);
  // Next önceki sayfayı gizli tutar (Activity); yalnız görünenler sayılır.
  await expect(page.locator(".ornek-yapraklar li:visible")).toHaveCount(8);
  expect(hatalar).toEqual([]);
});

test("dil sayfasından kalıp listesine, listeden kalıba", async ({ page }) => {
  await page.goto("/ingilizce");
  await page.getByRole("link", { name: /Tüm İngilizce kalıpları/ }).click();
  await expect(page).toHaveURL(/\/ingilizce\/kaliplar$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("İngilizce kalıpları");
  await expect(page.locator(".kalip-baglanti:visible")).toHaveCount(450);
  await page.locator('a[href="/ingilizce/kaliplar/i-am"]').first().click();
  await expect(page).toHaveURL(/\/ingilizce\/kaliplar\/i-am$/);
});

test("bilinmeyen kalıp ve henüz yayında olmayan dil bulunamaz", async ({ page }) => {
  await page.goto("/ingilizce/kaliplar/boyle-bir-kalip-yok");
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
  await expect(page.locator(".ornek-yapraklar")).toHaveCount(0);
  const r = await page.request.get("/arapca/kaliplar/ana");
  expect(r.status()).toBe(404);
});

test("sitemap ve robots kalıp sayfalarını listeler", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://pollangu.com/ingilizce/kaliplar/sitemap.xml");
  const sm = await (await request.get("/ingilizce/kaliplar/sitemap.xml")).text();
  expect(sm.match(/<loc>/g)).toHaveLength(451);
  expect(sm).toContain("<loc>https://pollangu.com/ingilizce/kaliplar/i-am</loc>");
  const ana = await (await request.get("/sitemap.xml")).text();
  expect(ana).toContain("<loc>https://pollangu.com/ingilizce/kaliplar</loc>");
});

test("İspanyolca kalıp sayfaları: liste, kalıp, lang, sitemap ve robots", async ({ page, request }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/ispanyolca");
  await page.getByRole("link", { name: /Tüm İspanyolca kalıpları/ }).click();
  await expect(page).toHaveURL(/\/ispanyolca\/kaliplar$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("İspanyolca kalıpları");
  // Listede çiçek başına bir bağlantı (450); aynı kalıp birden çok çiçekte geçerse tek sayfa (446).
  await expect(page.locator(".kalip-baglanti:visible")).toHaveCount(450);
  await page.locator('a[href="/ispanyolca/kaliplar/estoy"]').first().click();
  await expect(page).toHaveURL(/\/ispanyolca\/kaliplar\/estoy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("İspanyolca “Estoy” kalıbı");
  const cumleler = page.locator(".ornek-yapraklar li:visible");
  await expect(cumleler).toHaveCount(8);
  await expect(cumleler.first().locator("b")).toHaveAttribute("lang", "es");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://pollangu.com/ispanyolca/kaliplar/estoy",
  );
  await expect(page.getByRole("link", { name: "Bu çiçekle başla" })).toHaveAttribute("href", "/app?dil=es");

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://pollangu.com/ispanyolca/kaliplar/sitemap.xml");
  const sm = await (await request.get("/ispanyolca/kaliplar/sitemap.xml")).text();
  expect(sm.match(/<loc>/g)).toHaveLength(447);
  expect(sm).toContain("<loc>https://pollangu.com/ispanyolca/kaliplar/estoy</loc>");
  const ana = await (await request.get("/sitemap.xml")).text();
  expect(ana).toContain("<loc>https://pollangu.com/ispanyolca/kaliplar</loc>");
  expect(hatalar).toEqual([]);
});

for (const [kod, adres, ad, slug, kalip] of [
  ["de", "almanca", "Almanca", "ich-gern", "Ich … gern"],
  ["fr", "fransizca", "Fransızca", "je-suis", "Je suis"],
  ["it", "italyanca", "İtalyanca", "sono", "Sono"],
]) {
  test(`${ad} kalıp sayfaları: liste, kalıp, lang, sitemap ve robots`, async ({ page, request }) => {
    const hatalar: string[] = [];
    page.on("pageerror", (e) => hatalar.push(e.message));
    await page.goto(`/${adres}`);
    await page.getByRole("link", { name: new RegExp(`Tüm ${ad} kalıpları`) }).click();
    await expect(page).toHaveURL(new RegExp(`/${adres}/kaliplar$`));
    await expect(page.locator(".kalip-baglanti:visible")).toHaveCount(450);
    await page.goto(`/${adres}/kaliplar/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${ad} “${kalip}” kalıbı`);
    const cumleler = page.locator(".ornek-yapraklar li:visible");
    await expect(cumleler.first()).toBeVisible();
    await expect(cumleler.first().locator("b")).toHaveAttribute("lang", kod);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://pollangu.com/${adres}/kaliplar/${slug}`,
    );
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain(`Sitemap: https://pollangu.com/${adres}/kaliplar/sitemap.xml`);
    const sm = await (await request.get(`/${adres}/kaliplar/sitemap.xml`)).text();
    expect(sm).toContain(`<loc>https://pollangu.com/${adres}/kaliplar/${slug}</loc>`);
    expect(hatalar).toEqual([]);
  });
}
