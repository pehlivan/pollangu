import { expect, test, type Page } from "@playwright/test";
import flowers from "../icerik/yds/flowers.json" with { type: "json" };
import sorular from "../icerik/yds/soru-turu.json" with { type: "json" };

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
    // YDS'de mikrofon ve konuşma tanıma hiç çağrılmamalı: çağrılar sayılır.
    const w = window as unknown as { __mikrofon: number; __tanima: number; __ses: number };
    w.__mikrofon = 0;
    w.__tanima = 0;
    w.__ses = 0;
    if (navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = () => {
        w.__mikrofon++;
        return Promise.reject(new Error("test"));
      };
    const Tanima = function () {
      w.__tanima++;
    };
    Object.assign(window, { SpeechRecognition: Tanima, webkitSpeechRecognition: Tanima });
    const konus = speechSynthesis.speak.bind(speechSynthesis);
    speechSynthesis.speak = (u) => {
      w.__ses++;
      konus(u);
    };
  });
});

const sesSayaci = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { __mikrofon: number; __tanima: number; __ses: number };
    return { mikrofon: w.__mikrofon, tanima: w.__tanima, ses: w.__ses };
  });

const f1 = flowers[0]!;
const cevap = new Map(f1.yapraklar.map((y) => [y.turkce, y.kelime]));
const tumu = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);

async function kovandanYds(page: Page) {
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("kovan")).toContainText("Çiçeklerden bal yapılan yer");
  await expect(page.getByTestId("petek-atolye")).toContainText("yakında");
  await page.getByTestId("petek-sinavlar").click();
  await expect(page.getByTestId("sinavlar")).toContainText("IELTS");
  await page.getByTestId("sinav-yds").click();
  await expect(page.getByTestId("yds-kalan-gun")).toBeVisible();
}

test("yds: Kovan › Sınavlar › YDS; Flower Öğren → Oku → Yaz, Soru Turu, hasat; XP, seri ve seviye değişmez", async ({
  page,
}) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await page.goto("/app");
  // Menü: Kovan · Bugün · Bahçe · Lig · Profil; Bahçe'de sınav yok.
  await expect(page.locator(".uyg-nav button")).toHaveText(["Kovan", "Bugün", "Bahçe", "Lig", "Profil"]);
  await expect(page.getByTestId("seviyeler").getByRole("listitem")).toHaveCount(5);
  await expect(page.locator("main")).not.toContainText(/YDS|Sınav|Ücretsiz/);
  await kovandanYds(page);
  await expect(page.locator("main")).not.toContainText(/ücretsiz/i);
  await page.getByTestId("yds-basla").click();

  // 1 · Öğren: 8 cümle sırayla, ses ve cevap yok; Oku ve Yaz kilitli.
  await expect(page.getByText("YDS • Flower 1 / 90")).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["1 · Öğren", "2 · Oku", "3 · Yaz"]);
  await expect(page.getByRole("tab", { name: "2 · Oku" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toHaveCount(0);
  // Kalıbın kuralı: kural, yapı, dikkat ve sınavda; İngilizce parçalar lang="en".
  const kural = page.getByTestId("kalip-kurali");
  await expect(kural).toContainText("Kalıbın kuralı");
  await expect(kural).toContainText("YAPI");
  await expect(kural).toContainText("DİKKAT");
  await expect(kural).toContainText("SINAVDA");
  await expect(kural.locator('em[lang="en"]').first()).toHaveText("due to");
  for (let i = 0; i < 8; i++) {
    await expect(page.getByTestId("ogren-cumle")).toHaveText(f1.yapraklar[i]!.tam);
    await expect(page.getByTestId("ogren-cumle")).toHaveAttribute("lang", "en");
    await expect(page.getByTestId("ogren-tr")).toHaveText(f1.yapraklar[i]!.turkce);
    await page.getByTestId(i < 7 ? "ogren-sonraki" : "ogren-bitti").click();
  }

  // Öğren adımı sessiz.
  expect(await sesSayaci(page)).toEqual({ mikrofon: 0, tanima: 0, ses: 0 });

  // 2 · Oku: doğru yaprağı seç. Normal Flower'lardaki gibi ses var: Listen, 🐢 ve doğru cevap okunur.
  await expect(page.getByRole("tab", { name: /Oku/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Yavaş dinle" })).toBeVisible();
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  await expect.poll(async () => (await sesSayaci(page)).ses).toBeGreaterThan(0);
  for (let i = 0; i < 8; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page
      .locator(".crowns button:not([disabled]), .ccards button:not([disabled])")
      .filter({ has: page.locator(".cw", { hasText: tumu(cevap.get(tr)!) }) })
      .first()
      .click();
    await expect(page.getByTestId("xp")).toHaveText("0");
  }
  await expect(page.getByTestId("yds-flower-bitti")).toContainText("Oku adımını bitirdin");
  await page.getByTestId("yds-sonraki-adim").click();

  const okuSesi = (await sesSayaci(page)).ses;
  // Listen + doğru cevapların okunuşu (hızlı tıklamada bir önceki okuma iptal olabilir).
  expect(okuSesi).toBeGreaterThan(1);

  // 3 · Yaz: sessiz.
  // (Telefonda yazarken sekmeler gizlenir; yazma kutusu görünür.)
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Dinle", exact: true })).toHaveCount(0);
  for (let i = 0; i < 8; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap.get(tr)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.getByTestId("xp")).toHaveText("0");
  }
  await expect(page.getByTestId("yds-flower-bitti")).toContainText("FLOWER TAMAM");
  await page.getByTestId("yds-soru-turuna-gec").click();

  const qs = sorular.filter((q) => q.flower === 1);
  for (const [i, q] of qs.entries()) {
    await expect(page.getByTestId("yds-soru")).toHaveText(q.soru);
    const sik = i === 0 ? (["A", "B", "C", "D", "E"].find((h) => h !== q.dogru) as string) : q.dogru;
    await page.locator(`.sb-sik[data-sik="${sik}"]`).click();
    await expect(page.locator(`.sb-sik[data-sik="${q.dogru}"]`)).toHaveClass(/dogru/);
    if (i === 0) await expect(page.locator(`.sb-sik[data-sik="${sik}"]`)).toHaveClass(/yanlis/);
    await expect(page.getByText(q.aciklama)).toBeVisible();
    await page.getByTestId("yds-devam").click();
  }
  await expect(page.getByTestId("yds-tur-ozet")).toHaveText(`${qs.length - 1}/${qs.length}`);
  await expect(page.getByTestId("vizi-cheer")).toHaveCount(0);
  await page.getByRole("button", { name: "YDS Bahçesi'ne dön" }).click();

  await expect(page.getByTestId("yds-gunun-isi-bitti")).toBeVisible();
  await page.getByTestId("yds-hasat-ac").click();
  await expect(page.getByTestId("yds-tahmin")).toContainText("en az 30 cevap");
  await expect(page.getByTestId("yds-zayif")).toContainText("Flower 1");

  // Geri okları: Hasat → YDS → Sınavlar → Kovan.
  await page.getByRole("button", { name: "‹ YDS Bahçesi" }).click();
  await page.getByRole("button", { name: "‹ Sınavlar" }).click();
  await page.getByRole("button", { name: "‹ Kovan" }).click();
  await expect(page.getByTestId("kovan")).toBeVisible();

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
  // Mikrofon ve konuşma tanıma hiç; ses yalnız Oku adımında.
  expect(await sesSayaci(page)).toEqual({ mikrofon: 0, tanima: 0, ses: okuSesi });
  expect(hatalar).toEqual([]);
});

test("yds: derin bağlantı YDS ana ekranını açar; Soru Turu'ndan 'Flower'ı hatırla' Öğren adımına götürür", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav) localStorage.setItem("pollangu", JSON.stringify({ ...k, sinav: { yds: { b: { "1": 1 } } } }));
  });
  await page.goto("/app?mod=kovan-yds");
  await expect(page.getByTestId("yds-bahcesi")).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("nav-kovan")).toHaveClass(/on/);
  await page.getByTestId("yds-tur-basla").click();
  await page.getByTestId("yds-hatirla").click();
  await expect(page.getByTestId("ogren-adimi")).toBeVisible();
  await expect(page.getByTestId("ogren-cumle")).toHaveText(f1.yapraklar[0]!.tam);
});
