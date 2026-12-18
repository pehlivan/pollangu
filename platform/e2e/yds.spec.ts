import { expect, test } from "@playwright/test";
import flowers from "../icerik/yds/flowers.json" with { type: "json" };
import sorular from "../icerik/yds/soru-turu.json" with { type: "json" };

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
  });
});

const f1 = flowers[0]!;
const cevap = new Map(f1.yapraklar.map((y) => [y.turkce, y.kelime]));

test("yds: misafir Flower 1'i yazar, Soru Turu'nu çözer, hasat kartı; XP, seri ve seviye değişmez", async ({
  page,
}) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/app");
  const kart = page.getByTestId("yds-kart");
  await expect(kart).toContainText("B1 ve üstü");
  await expect(page.getByTestId("seviyeler").getByRole("listitem")).toHaveCount(5);
  await kart.click();
  await expect(page.getByTestId("yds-kalan-gun")).toBeVisible();
  await page.getByTestId("yds-basla").click();

  await expect(page.getByText("YDS • Flower 1 / 90")).toBeVisible();
  await page.getByRole("tab", { name: "Yazma" }).click();
  for (let i = 0; i < 8; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    expect(cevap.get(tr), tr).toBeTruthy();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap.get(tr)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.getByTestId("xp")).toHaveText("0");
  }
  await expect(page.getByTestId("yds-flower-bitti")).toBeVisible();
  await page.getByTestId("yds-soru-turuna-gec").click();

  const qs = sorular.filter((q) => q.flower === 1);
  for (const [i, q] of qs.entries()) {
    await expect(page.getByTestId("yds-soru")).toHaveText(q.soru);
    // İlk soru yanlış, öbürleri doğru cevaplanır.
    const sik = i === 0 ? (["A", "B", "C", "D", "E"].find((h) => h !== q.dogru) as string) : q.dogru;
    await page.locator(`.sb-sik[data-sik="${sik}"]`).click();
    await expect(page.locator(`.sb-sik[data-sik="${q.dogru}"]`)).toHaveClass(/dogru/);
    if (i === 0) await expect(page.locator(`.sb-sik[data-sik="${sik}"]`)).toHaveClass(/yanlis/);
    await expect(page.getByText(q.aciklama)).toBeVisible();
    await page.getByTestId("yds-devam").click();
  }
  await expect(page.getByTestId("yds-tur-ozet")).toHaveText(`${qs.length - 1}/${qs.length}`);
  await expect(page.getByTestId("yds-siradaki-flower")).toBeVisible();
  await page.getByRole("button", { name: "YDS Bahçesi'ne dön" }).click();

  await expect(page.getByTestId("yds-flower-1")).toBeVisible();
  await page.getByTestId("yds-hasat-ac").click();
  await expect(page.getByTestId("yds-tahmin")).toContainText("en az 30 cevap");
  await expect(page.getByTestId("yds-zayif")).toContainText("Flower 1");

  // 390 px'te yatay taşma yok.
  await page.setViewportSize({ width: 390, height: 844 });
  const tasma = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(tasma).toBeLessThanOrEqual(0);

  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.xp).toBe(0);
  expect(kayit.done).toEqual({});
  expect(kayit.streak?.n ?? 0).toBe(0);
  expect(Object.keys(kayit.sinav.yds.c)).toHaveLength(qs.length);
  expect(kayit.sinav.yds.b["1"]).toBeTruthy();
  expect(hatalar).toEqual([]);
});
