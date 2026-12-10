import { expect, test, type Page } from "@playwright/test";

/** Sayfada JS hatası ya da kendi sunucumuzdan başarısız istek olmamalı. */
function hataTopla(page: Page) {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(`JS: ${e.message}`));
  page.on("response", (r) => {
    if (r.url().startsWith("http://localhost") && r.status() >= 400) hatalar.push(`${r.status()} ${r.url()}`);
  });
  return hatalar;
}

test("tanıtım sayfası açılır ve uygulamaya geçilir", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("img", { name: /pollangu/i })).toBeVisible();
  await page.getByRole("link", { name: "Uygulamaya gir →" }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("button", { name: "Misafir olarak keşfet" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("giriş ve admin sayfaları açılır", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/giris");
  await expect(page.getByRole("heading", { name: "Giriş yap" })).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Yönetim paneli" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("olmayan sayfa 404 verir", async ({ page }) => {
  const yanit = await page.goto("/boyle-bir-sayfa-yok");
  expect(yanit?.status()).toBe(404);
  await expect(page.getByText("Bu sayfa bulunamadı")).toBeVisible();
});
