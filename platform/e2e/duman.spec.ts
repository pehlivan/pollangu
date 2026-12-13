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
  await expect(page.getByRole("link", { name: "Pollangu ana sayfa" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Hemen başla" }).first().click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("button", { name: "Misafir olarak keşfet" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("tanıtım sayfasındaki mini oyun yanlışı reddeder, doğruyla çiçeği doldurur", async ({ page }) => {
  const hatalar = hataTopla(page);
  // Yapraklar sürekli sallanır; hareketi azaltınca tıklamalar beklemeden çalışır.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const yapraklar = page.getByRole("group", { name: "Yapraklar" });
  await yapraklar.scrollIntoViewIfNeeded();
  const cevap: Record<string, string> = {
    Gideceğim: "go",
    "Su içeceğim": "drink water",
    Başlayacağım: "start",
    Bitireceğim: "finish",
    "Bir mesaj göndereceğim": "send a message",
    "Seni arayacağım": "call you",
    "Sana yardım edeceğim": "help you",
    "Yarın geleceğim": "come tomorrow",
  };
  const hedef = page.locator(".oyun-hedef");
  // Yanlış yaprak: ilerleme değişmez.
  const ilk = (await hedef.textContent())!.trim();
  const yanlis = Object.values(cevap).find((k) => k !== cevap[ilk])!;
  await yapraklar.getByRole("button", { name: yanlis, exact: true }).click();
  await expect(page.locator(".oyun-xp")).toContainText("0 XP");
  for (let i = 0; i < 8; i++) {
    const t = (await hedef.textContent())!.trim();
    await yapraklar.getByRole("button", { name: cevap[t]!, exact: true }).click();
  }
  await expect(page.getByText("Çiçeğin açtı!")).toBeVisible();
  await expect(page.locator(".oyun-xp")).toContainText("80 XP");
  expect(hatalar).toEqual([]);
});

test("giriş sayfası Google ve e-posta seçeneklerini gösterir", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/giris");
  await expect(page.getByRole("heading", { name: "Giriş yap" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Google ile devam et" })).toBeVisible();
  await expect(page.getByLabel("E-posta")).toBeVisible();
  await expect(page.getByLabel("Şifre")).toBeVisible();
  await page.getByRole("button", { name: "Hesabın yok mu? Kayıt ol" }).click();
  await expect(page.getByRole("button", { name: "Hesap oluştur" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("kayıt formu hatalı e-posta ve zayıf şifreyi Firebase'e göndermeden reddeder", async ({ page }) => {
  await page.goto("/giris");
  const uyari = page.getByRole("alert").filter({ hasText: /\S/ });
  await page.getByRole("button", { name: "Hesabın yok mu? Kayıt ol" }).click();
  await page.getByLabel("E-posta").fill("in@gm.com");
  await page.getByLabel("Şifre", { exact: true }).fill("abc");
  await page.getByRole("button", { name: "Hesap oluştur" }).click();
  await expect(uyari).toContainText("in@gmail.com");
  await page.getByRole("button", { name: "in@gmail.com adresini kullan" }).click();
  await expect(page.getByLabel("E-posta")).toHaveValue("in@gmail.com");
  await page.getByRole("button", { name: "Hesap oluştur" }).click();
  await expect(uyari).toContainText("en az 8 karakter");
  await page.getByLabel("Şifre", { exact: true }).fill("cicek2026");
  await page.getByLabel("Şifre (tekrar)").fill("cicek2027");
  await page.getByRole("button", { name: "Hesap oluştur" }).click();
  await expect(uyari).toContainText("Şifreler aynı değil");
});

test("girişsiz admin isteği giriş sayfasına yönlenir", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/giris\?devam=\/admin$/);
  await expect(page.getByRole("heading", { name: "Giriş yap" })).toBeVisible();
});

test("sahte oturum çereziyle admin açılmaz", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "__session", value: "sahte", url: baseURL! }]);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/giris/);
});

test("gizlilik politikası açılır, alt bilgiden bağlantısı var", async ({ page }) => {
  await page.goto("/");
  await page.locator("footer").getByRole("link", { name: "Gizlilik Politikası" }).click();
  await expect(page).toHaveURL(/\/gizlilik$/);
  await expect(page.getByRole("heading", { level: 1, name: "Gizlilik Politikası" })).toBeVisible();
  await expect(page).toHaveTitle(/Gizlilik Politikası/);
  await expect(page.getByRole("link", { name: "info@pollangu.com" })).toHaveAttribute(
    "href",
    "mailto:info@pollangu.com",
  );
});

test("olmayan sayfa 404 verir", async ({ page }) => {
  const yanit = await page.goto("/boyle-bir-sayfa-yok");
  expect(yanit?.status()).toBe(404);
  await expect(page.getByText("Bu sayfa bulunamadı")).toBeVisible();
});

test("eski sitenin hash adresleri uygulamaya yönlenir", async ({ page }) => {
  await page.goto("/#/cicek/1/3");
  await expect(page).toHaveURL(/\/app$/);
  await page.goto("/index.html");
  await expect(page).toHaveURL(/\/$/);
});

test("yönetim alt sayfaları ve CSV girişsiz açılmaz", async ({ page, request }) => {
  for (const yol of ["/admin/kullanicilar", "/admin/beceriler", "/admin/kampanyalar", "/admin/kullanicilar/abc"]) {
    await page.goto(yol);
    await expect(page).toHaveURL(/\/giris\?devam=\/admin/);
  }
  expect((await request.get("/admin/kullanicilar/csv")).status()).toBe(401);
});
