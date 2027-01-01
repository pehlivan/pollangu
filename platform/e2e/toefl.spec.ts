import { expect, test } from "@playwright/test";
import veri from "../icerik/toefl/parcalar.json" with { type: "json" };

const p1 = veri.parcalar[0]!;
const p2 = veri.parcalar[1]!;
const on = (m: string) => [...m.matchAll(/([A-Za-z'’]*)(_+)/g)].map((x) => x[1]!);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "en", done: {}, guest: 1, seeded: 1 }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    localStorage.setItem(
      "pl-orman-gizle",
      JSON.stringify(["tr-en", "tr-es", "tr-de", "tr-fr", "tr-it", "tr-ar", "tr-ru", "en-tr"]),
    );
    localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
    // Konuşma tanıma bu testte yok: Görev'de yazılı cevaba geçilir.
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined });
  });
});

const kayit = (page: import("@playwright/test").Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));

test("toefl: Kovan › Sınavlar'da TOEFL ve IELTS açık; derin bağlantı ana ekranı açar", async ({ page }) => {
  await page.goto("/app?mod=kovan-toefl");
  await expect(page.getByTestId("toefl-bahcesi")).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByTestId("toefl-tahmin-yok")).toBeVisible();
  await expect(page.getByText("20 Parça daha yakında")).toBeVisible();
  await page.getByText("‹ Sınavlar").click();
  await expect(page.getByTestId("sinav-toefl")).toContainText("10 Parça · dört beceri · B1 ve üstü için");
  await expect(page.getByTestId("sinavlar").getByText("IELTS")).toBeVisible();
});

test("toefl: Parça 1 Oku → kalıplar soru sonrası işaretlenir; adımlar sırayla açılır; XP değişmez", async ({
  page,
}) => {
  await page.goto("/app?mod=kovan-toefl");
  await page.getByTestId("toefl-devam").click();
  await expect(page.getByTestId("toefl-adim-dinle")).toBeDisabled();
  await page.getByTestId("toefl-adim-oku").click();
  await expect(page.locator("mark.tf-kalip")).toHaveCount(0);
  await page.getByTestId("toefl-sorulara-gec").click();
  for (const q of p1.oku.sorular) {
    await page.locator(`.sb-sik[data-sik="${q.dogru}"]`).click();
    await expect(page.locator(".sb-sik.dogru")).toHaveCount(1);
    await page.getByTestId("toefl-devam-soru").click();
  }
  await expect(page.getByTestId("toefl-sonuc-ozet")).toHaveText("5/5");
  await expect(page.locator("mark.tf-kalip").first()).toBeVisible();
  await page.getByTestId("toefl-parcaya-don").click();
  await expect(page.getByTestId("toefl-flower-1")).toBeEnabled();
  await expect(page.getByTestId("toefl-adim-dinle")).toBeDisabled();
  const k = await kayit(page);
  expect(k.xp).toBe(20);
  expect(k.sinav.toefl.g["1"].o).toBe(p1.oku.sorular.map((q) => q.dogru).join(""));
  expect(k.sinav.yds).toBeUndefined();
});

test("toefl: Flower Öğren ile açılır, kalıbın kuralı görünür; dinlemesiz dört sekme", async ({ page }) => {
  await page.addInitScript(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem("pollangu", JSON.stringify({ ...k, sinav: { toefl: { g: { 1: { o: "AAAAA" } } } } }));
  });
  await page.goto("/app?mod=kovan-toefl");
  await page.getByTestId("toefl-parca-1").click();
  await page.getByTestId("toefl-flower-1").click();
  await expect(page.getByTestId("ogren-adimi")).toBeVisible();
  await expect(page.getByTestId("ogren-cumle")).toHaveText(p1.flowers[0]!.yapraklar[0]!.tam);
  await expect(page.getByTestId("kalip-kurali")).toBeVisible();
  await expect(page.locator(".segm button")).toHaveText(["Öğren", "Okuma", "Yazma", "Konuşma"]);
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("toefl: Okuma'da 4. doğrudan sonra ara ekran; 'Devam et' ya da sıradaki beceri (Yazma)", async ({ page }) => {
  const f = p1.flowers[0]!;
  const anahtar = `0|Parça 1|${f.kalip}`;
  // Okuma'da 3 yaprak dolu: bir doğru daha 4'e tamamlar.
  await page.addInitScript((a) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem(
        "pollangu",
        JSON.stringify({
          ...k,
          sinav: { toefl: { p: { [a]: "00000000.22200000.00000000.00000000" }, g: { 1: { o: "AAAAA" } } } },
        }),
      );
  }, anahtar);
  const cevap = new Map(f.yapraklar.map((y) => [y.turkce, y.kelime]));
  const tumu = (s: string) => new RegExp(`^${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
  await page.goto("/app?mod=kovan-toefl");
  await page.getByTestId("toefl-parca-1").click();
  await page.getByTestId("toefl-flower-1").click();
  await page.getByRole("tab", { name: "Okuma" }).click();
  for (let i = 0; i < 8; i++) {
    if (await page.getByTestId("toefl-ara").isVisible()) break;
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page
      .locator(".crowns button:not([disabled]), .ccards button:not([disabled])")
      .filter({ has: page.locator(".cw", { hasText: tumu(cevap.get(tr)!) }) })
      .first()
      .click();
    await page.waitForTimeout(1900);
  }
  const ara = page.getByTestId("toefl-ara");
  await expect(ara).toContainText("Okuma: 4 doğru!");
  await expect(page.getByTestId("toefl-devam")).toContainText("cümle kaldı");
  await expect(page.getByTestId("toefl-sonraki-beceri")).toHaveText("Yazma adımına geç →");
  await page.getByTestId("toefl-sonraki-beceri").click();
  // Yazma turu baştan başlar (mobilde yazma kutusu açıkken sekmeler gizlenir).
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  await expect(page.locator(".rbadge")).toContainText("0 / 8 Yaprak Doldu");
});

test("toefl: Dinle → Görev (yazılı konuşma, misafire ipucu kartı) → Soru Turu → Parça tamam", async ({ page }) => {
  await page.addInitScript(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ ...k, sinav: { toefl: { b: { 1: 1, 2: 1, 3: 1 }, g: { 1: { o: "AAAAA" } } } } }),
      );
  });
  await page.goto("/app?mod=kovan-toefl");
  await page.getByTestId("toefl-parca-1").click();
  await page.getByTestId("toefl-adim-dinle").click();
  await expect(page.getByTestId("toefl-metin")).toHaveCount(0);
  await page.getByTestId("toefl-sorulara-gec").click();
  for (const q of p1.dinle.sorular) {
    await page.locator(`.sb-sik[data-sik="${q.dogru}"]`).click();
    await page.getByTestId("toefl-devam-soru").click();
  }
  await page.getByTestId("toefl-metni-goster").click();
  await expect(page.getByTestId("toefl-metin")).toBeVisible();
  await page.getByTestId("toefl-parcaya-don").click();

  await page.getByTestId("toefl-adim-gorev").click();
  await expect(page.getByTestId("toefl-ipucu")).toBeVisible();
  await expect(page.getByTestId("toefl-geri-bildirim-al")).toHaveCount(0);
  for (let i = 0; i < 4; i++) {
    await page.getByTestId("toefl-konus-basla").click();
    await page.getByTestId("toefl-konus-yazi").fill("This process is known as teamwork.");
    await page.getByTestId("toefl-konus-bitir").click();
    await page.getByTestId("toefl-konus-sonraki").click();
    if (i === 0) {
      // Yaz'a bakıp dönünce Konuş baştan başlamaz; Parça'ya çıkıp dönünce de kalınan sorudan sürer.
      await page.getByTestId("toefl-sekme-yaz").click();
      await page.getByTestId("toefl-yaz-yazi").fill("Draft");
      await page.getByRole("tab", { name: /Konuş/ }).click();
      await expect(page.getByTestId("toefl-konus")).toContainText("2/4");
      await page.getByTestId("toefl-sekme-yaz").click();
      await expect(page.getByTestId("toefl-yaz-yazi")).toHaveValue("Draft");
      await page.getByTestId("toefl-yaz-yazi").fill("");
      await page.getByRole("tab", { name: /Konuş/ }).click();
      await page.getByRole("button", { name: /Parça 1/ }).click();
      await page.getByTestId("toefl-adim-gorev").click();
      await expect(page.getByTestId("toefl-konus")).toContainText("2/4");
    }
  }
  await expect(page.getByTestId("toefl-yaz")).toBeVisible();
  // Türkçe yönerge: kendi görüş, tartışmacıların adı, hedef kelime.
  const yonerge = page.getByTestId("toefl-yonerge");
  await expect(yonerge).toContainText("Ne yazacaksın?");
  await expect(yonerge).toContainText("kendi görüşünle");
  await expect(yonerge).toContainText("Maya ya da Daniel");
  await expect(yonerge).toContainText("en az 100 kelime · gerçek sınavda 10 dakika");
  await expect(page.getByTestId("toefl-model")).toHaveCount(0);
  await expect(page.getByTestId("toefl-yaz-bitir")).toBeDisabled();
  await page.getByTestId("toefl-yaz-yazi").fill(Array(25).fill("idea").join(" "));
  await expect(page.getByTestId("toefl-kelime")).toHaveText("25 kelime · hedef 100+");
  await page.getByTestId("toefl-model-goster").click();
  await expect(page.getByTestId("toefl-model")).toBeVisible();
  await page.getByTestId("toefl-yaz-bitir").click();

  await page.getByTestId("toefl-adim-tur").click();
  for (const t of p1.soru_turu) {
    const o = on(t.harf_tamamla.metin);
    for (let i = 0; i < o.length; i++)
      await page.getByTestId(`toefl-harf-${i}`).fill(t.harf_tamamla.cevaplar[i]!.slice(o[i]!.length).toUpperCase());
    await page.getByTestId("toefl-kontrol").click();
    await expect(page.getByText("Doğru! 🌸")).toBeVisible();
    await page.getByTestId("toefl-devam-soru").click();
    // Cümle Kur: yanlış sıra (ters) → "Bu sefer olmadı", doğrusu gösterilir.
    const n = t.cumle_kur.parcalar.length;
    for (let i = n - 1; i >= 0; i--) await page.getByTestId(`toefl-parcacik-${i}`).click();
    await page.getByTestId("toefl-kontrol").click();
    await page.getByTestId("toefl-devam-soru").click();
    await page.locator(`.sb-sik[data-sik="${t.cevabi_sec.dogru}"]`).click();
    await page.getByTestId("toefl-devam-soru").click();
  }
  const po = on(p1.parca_turu.metin);
  for (let i = 0; i < 10; i++)
    await page.getByTestId(`toefl-harf-${i}`).fill(p1.parca_turu.cevaplar[i]!.slice(po[i]!.length));
  await page.getByTestId("toefl-kontrol").click();
  await expect(page.getByTestId("toefl-parca-turu-sonuc")).toHaveText("10/10 doğru");
  await page.getByTestId("toefl-parca-turu-bitir").click();
  await expect(page.getByTestId("toefl-tur-ozet")).toContainText("Parça Turu 10/10");
  const k = await kayit(page);
  expect(k.xp).toBe(20);
  expect(k.sinav.toefl.g["1"].t).toBeGreaterThan(0);
  await page.getByTestId("toefl-siradaki-parca").click();
  await expect(page.getByTestId("toefl-siradaki")).toContainText(`Parça ${p2.no}`);
});

test("toefl: Petek Defteri'nde TOEFL girdileri, filtre ve Zorlandıklarım; Parça'ya gider", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  const okuBitti = "A".repeat(p1.oku.sorular.length);
  await page.addInitScript((o) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem(
        "pollangu",
        JSON.stringify({
          ...k,
          sinav: {
            toefl: { g: { 1: { o } }, b: { 1: 20000 }, z: { "t-f01": { g: 20000, d: 0, k: "s" } } },
            ielts: { i: 1, g: { 1: { o: "111111" } } },
          },
        }),
      );
  }, okuBitti);
  await page.goto("/app");
  await page.getByTestId("nav-kovan").click();
  await page.getByTestId("petek-defter").click();
  // YDS'ye başlanmadığı için TOEFL (başlanmış ilk sınav) seçili açılır.
  await expect(page.getByTestId("defter-sinav-toefl")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("petek-defteri")).toContainText("Kovan · TOEFL kalıp ve kelimelerin");
  await expect(page.locator('[data-testid="defter-girdi"][data-id="t-f01"]')).toContainText("Zorlandım");
  await expect(page.locator('[data-testid="defter-girdi"][data-id="t-w-swarm"]')).toBeVisible();
  await expect(page.getByTestId("defter-girdi")).toHaveCount(1 + p1.petek_defteri.kelimeler.length);
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("1");
  // "Zorlandım" yalnız TOEFL ilerlemesine yazılır.
  await page.locator('[data-testid="defter-girdi"][data-id="t-w-swarm"]').getByTestId("defter-zorlandim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("2");
  const k = await kayit(page);
  expect(k.sinav.toefl.z["t-w-swarm"].k).toBe("m");
  expect(k.sinav.ielts.z).toBeUndefined();
  // Zorlandıklarım TOEFL listesini gösterir.
  await page.getByTestId("defter-zorlandiklarim").click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(2);
  await page.getByText("‹ Petek Defteri").click();
  // IELTS filtresine geçilir; sonra TOEFL girdisinden Parça'ya gidilir.
  await page.getByTestId("defter-sinav-ielts").click();
  await expect(page.getByTestId("petek-defteri")).toContainText("Kovan · IELTS");
  await page.getByTestId("defter-sinav-toefl").click();
  await page.locator('[data-testid="defter-girdi"][data-id="t-f01"]').getByTestId("defter-flower").click();
  await expect(page.getByRole("heading", { name: p1.baslik })).toBeVisible();
  expect(hatalar).toEqual([]);
});
