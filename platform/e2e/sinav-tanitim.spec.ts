import { expect, test } from "@playwright/test";

test("ana sayfa sınav bandı: YDS ve TOEFL hazır, IELTS yakında", async ({ page }) => {
  await page.goto("/");
  const bant = page.locator("#sinavlar");
  await expect(bant.getByRole("heading", { name: "Sınavlara Pollangu ile hazırlan" })).toBeVisible();
  await expect(bant.locator('a[href="/yds"]')).toContainText("90 sınav kalıbı");
  const toefl = bant.locator('a[href="/app?mod=kovan-toefl"]');
  await expect(toefl).toContainText("10 Parça");
  await expect(toefl).toContainText("Hazır");
  await expect(bant.locator(".sinav-kart.yakinda")).toHaveText([/IELTS\s*Yakında/]);
  await bant.getByRole("link", { name: "Tüm sınavlar →" }).click();
  await expect(page).toHaveURL(/\/sinavlar$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sınavlara Pollangu ile hazırlan");
});

test("/yds: soru türlerine göre 90 kalıp; kalıp sayfasında kural, 8 cümle, tek soru, kelimeler", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/yds");
  await expect(page).toHaveTitle("YDS hazırlık: kalıplar, örnek cümleler ve sorular · Pollangu");
  await expect(page.locator(".yds-kalip-satir")).toHaveCount(90);
  await expect(page.locator("#kelime h2")).toContainText("Sorular 1–6");
  await page.locator('a[href="/yds/kaliplar/this-decline-is-largely-due-to"]').click();
  await expect(page).toHaveURL(/\/yds\/kaliplar\/this-decline-is-largely-due-to$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("YDS kalıbı: “This decline is largely due to”");
  await expect(page.locator(".yds-kural:visible")).toContainText("bir sonucun sebebini verir");
  await expect(page.locator(".ornek-yapraklar:visible li")).toHaveCount(8);
  await expect(page.locator(".ornek-yapraklar:visible li b").first()).toHaveAttribute("lang", "en");
  // Kalıp başına tek örnek soru; cevap açılır kutuda.
  await expect(page.locator(".yds-soru:visible")).toHaveCount(1);
  await expect(page.locator(".yds-soru:visible details p")).toBeHidden();
  await page.locator(".yds-soru:visible summary").click();
  await expect(page.locator(".yds-soru:visible details p")).toContainText("Doğru cevap: due to");
  await expect(page.locator(".yds-kelimeler:visible dt").first()).toHaveText("due to");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://pollangu.com/yds/kaliplar/this-decline-is-largely-due-to",
  );
  await expect(page.getByRole("link", { name: "Bu kalıbı çalış" })).toHaveAttribute("href", "/app?mod=kovan-yds");
  expect(hatalar).toEqual([]);
});

test("YDS sitemap ve robots; /yds/kaliplar listeye yönlenir", async ({ request, page }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://pollangu.com/yds/sitemap.xml");
  const sm = await (await request.get("/yds/sitemap.xml")).text();
  expect(sm.match(/<loc>/g)).toHaveLength(92);
  expect(sm).toContain("<loc>https://pollangu.com/sinavlar</loc>");
  await page.goto("/yds/kaliplar");
  await expect(page).toHaveURL(/\/yds#kaliplar$/);
});

test("ana sayfadan geçişte YDS kural kutusu ve kartlar görünür kalır (belirme animasyonu)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator('#sinavlar a[href="/yds"]').click();
  await expect(page).toHaveURL(/\/yds$/);
  await page.locator('a[href="/yds/kaliplar/scientists-have-long-debated"]').click();
  await expect(page).toHaveURL(/scientists-have-long-debated$/);
  const kural = page.locator(".yds-kural:visible");
  await kural.scrollIntoViewIfNeeded();
  await expect.poll(() => kural.evaluate((o) => getComputedStyle(o).opacity)).toBe("1");
});
