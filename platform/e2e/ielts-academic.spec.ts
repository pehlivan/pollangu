import { expect, test, type Page } from "@playwright/test";
import veri from "../icerik/ielts/ielts-academic-dosyalar.json" with { type: "json" };

type Grup = { tip: string; sorular: { soru: string; dogru: string; kabul?: string[] }[] };
const d1 = veri.dosyalar[0]!;
const YAZILI = ["ozet", "sema", "tamamlama", "kisa_cevap"];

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
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined });
  });
});

const kayit = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
const baslangic = (page: Page, ielts: object) =>
  page.addInitScript((i) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav) localStorage.setItem("pollangu", JSON.stringify({ ...k, sinav: { ielts: i } }));
  }, ielts);

test("ielts academic: ilk girişte tür sorusu; Academic seçilince hedef sorusu ve Dosya listesi", async ({ page }) => {
  await page.goto("/app?mod=kovan-ielts");
  await expect(page.getByTestId("ielts-tur-sorusu")).toContainText("Hangi IELTS'e hazırlanıyorsun?");
  await page.getByTestId("ielts-tur-academic").click();
  await expect(page.getByTestId("ielts-ilk-giris")).not.toContainText("Bu bölüm General Training içindir");
  await page.getByTestId("ielts-hedef-7").click();
  await page.getByTestId("ielts-ilk-kaydet").click();
  await expect(page.getByTestId("ielts-academic")).toBeVisible();
  await expect(page.getByTestId("ielts-sekme-academic")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("ielts-academic-siradaki")).toContainText("Task 1 · çizgi grafik");
  await expect(page.getByText("20 Dosya daha yakında")).toBeVisible();
  expect((await kayit(page)).sinav.ielts).toMatchObject({ i: 1, h: 7, tur: "academic" });
  // Sekmeyle GT'ye geçilir ve seçim saklanır.
  await page.getByTestId("ielts-sekme-gt").click();
  await expect(page.getByTestId("ielts-siradaki")).toContainText("Sahne 1");
  expect((await kayit(page)).sinav.ielts.tur).toBe("gt");
});

test("ielts academic: 'Emin değilim' GT'yi açar ve kurum notunu gösterir", async ({ page }) => {
  await page.goto("/app?mod=kovan-ielts");
  await page.getByTestId("ielts-tur-emin-degil").click();
  await page.getByTestId("ielts-simdi-degil").click();
  await expect(page.getByTestId("ielts-emin-degil")).toContainText("Başvurduğun kurumun istediği türü seç");
  await expect(page.getByTestId("ielts-siradaki")).toBeVisible();
});

test("ielts academic: GT'yi önceden açmış kullanıcıya yalnız tür sorulur; &tur=academic soruyu atlar", async ({
  page,
}) => {
  await baslangic(page, { i: 1 });
  await page.goto("/app?mod=kovan-ielts");
  await expect(page.getByTestId("ielts-tur-sorusu")).toBeVisible();
  await page.goto("/app?mod=kovan-ielts&tur=academic");
  await expect(page.getByTestId("ielts-academic")).toBeVisible();
  await expect(page.getByTestId("ielts-ilk-giris")).toHaveCount(0);
});

test("ielts academic: Oku gruplu sorular hepsi doğru → 7/7, yalnız Academic ilerlemesine yazılır", async ({ page }) => {
  await baslangic(page, { i: 1, tur: "academic" });
  await page.goto("/app?mod=kovan-ielts");
  await page.getByTestId("ielts-academic-devam").click();
  await page.getByTestId("ielts-adim-oku").click();
  await expect(page.getByTestId("ielts-metin")).toContainText("A");
  await expect(page.getByTestId("ielts-grup-baslik")).toBeVisible();
  await expect(page.getByTestId("ielts-ipucu-baslik")).toContainText("fazladan başlık");
  let i = 0;
  for (const g of d1.oku.soru_gruplari as Grup[]) {
    for (const q of g.sorular) {
      if (YAZILI.includes(g.tip)) {
        const kutu =
          g.tip === "ozet" || g.tip === "sema"
            ? page.getByTestId("ielts-oku-sorular").getByLabel(new RegExp(`^\\${q.soru.slice(0, -1)}\\)`))
            : page.getByTestId(`ielts-soru-${i}`).getByTestId("ielts-bosluk");
        await kutu.fill(q.kabul?.[0] ?? q.dogru);
      } else await page.getByTestId(`ielts-soru-${i}`).locator(`.sb-sik[data-sik="${q.dogru}"]`).click();
      i++;
    }
  }
  await page.getByTestId("ielts-kontrol").click();
  await expect(page.getByTestId("ielts-oku-sonuc")).toContainText("7/7");
  await expect(page.getByTestId("ielts-tuzaklar").first()).toBeVisible();
  const k = await kayit(page);
  expect(k.sinav.ielts.academic.g[1].o).toBe("1111111");
  expect(k.sinav.ielts.g).toBeUndefined();
  expect(k.xp).toBe(20);
});

test("ielts academic: Task 1 grafik, tablo görünümü, rakam uyarısı ve paragraf paragraf model", async ({ page }) => {
  await baslangic(page, {
    i: 1,
    tur: "academic",
    academic: { g: { 1: { o: "1111111", l: "111111" } }, b: { 1: 20000, 2: 20000, 3: 20000 } },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/app?mod=kovan-ielts");
  await page.getByTestId("ielts-dosya-1").click();
  await page.getByTestId("ielts-adim-gorev").click();
  const grafik = page.getByTestId("ielts-grafik-line");
  await expect(grafik).toBeVisible();
  await expect(grafik).toHaveAttribute("aria-label", d1.gorev.yaz.gorev);
  const gen = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(gen).toBeLessThanOrEqual(390);
  await page.getByTestId("ielts-grafik-tablo").click();
  await expect(grafik.locator("table")).toBeVisible();
  await expect(page.getByTestId("ielts-task1-kural")).toHaveText(
    "Task 1'de yalnızca grafikte görüneni yaz; neden ve görüş ekleme.",
  );
  await expect(page.getByTestId("ielts-model-goster")).toHaveCount(0);
  const metin = `The chart shows passenger numbers. Overall, numbers rose. In one year the total reached 125,000 passengers. ${"More words follow here to pass the limit. ".repeat(8)}`;
  await page.getByTestId("ielts-yaz-yazi").fill(metin);
  await page.getByTestId("ielts-model-goster").click();
  await expect(page.getByTestId("ielts-rakam-uyari")).toContainText("Bu sayı grafikte yok: 125");
  await page.getByTestId("ielts-rakam-devam").click();
  await expect(page.getByTestId("ielts-model").locator("p")).toHaveCount(d1.gorev.yaz.model.length);
});

test("ielts academic: Kovan satırının alt yazısı iki türü anar", async ({ page }) => {
  await page.goto("/app");
  await page.getByTestId("nav-kovan").click();
  await page.getByTestId("petek-sinavlar").click();
  await expect(page.getByTestId("sinav-ielts")).toContainText("General Training · Academic");
});

test("ielts academic: Flower becerileri sırayla açılır; 4 doğru sıradakini açar", async ({ page }) => {
  const f = d1.flowers[0]!;
  await baslangic(page, {
    i: 1,
    tur: "academic",
    academic: { g: { 1: { o: "1111111" } }, p: { [`0|Dosya 1|${f.kalip}`]: "00000000.22200000.00000000.00000000" } },
  });
  await page.goto("/app?mod=kovan-ielts");
  await page.getByTestId("ielts-dosya-1").click();
  await page.getByTestId("ielts-flower-1").click();
  await expect(page.getByTestId("flower-adim-reading")).toBeEnabled();
  await expect(page.getByTestId("flower-adim-writing")).toBeDisabled();
  await expect(page.getByTestId("flower-adim-speaking")).toBeDisabled();
  // Okuma'da 4. dolu yaprak Yazma'yı açar (kayıt güncellenince sekme açılır).
  await page.evaluate((k) => {
    const x = JSON.parse(localStorage.getItem("pollangu")!);
    x.sinav.ielts.academic.p[k] = "00000000.22220000.00000000.00000000";
    localStorage.setItem("pollangu", JSON.stringify(x));
  }, `0|Dosya 1|${f.kalip}`);
  await page.goto("/app?mod=kovan-ielts");
  await page.getByTestId("ielts-dosya-1").click();
  await page.getByTestId("ielts-flower-1").click();
  await expect(page.getByTestId("flower-adim-writing")).toBeEnabled();
  await expect(page.getByTestId("flower-adim-speaking")).toBeDisabled();
  await expect(page.getByTestId("flower-adim-writing")).toHaveAttribute("aria-selected", "true");
});

test("ielts academic: Petek Defteri'nde Academic girdileri; işaretler Academic ilerlemesine yazılır", async ({
  page,
}) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  await baslangic(page, {
    i: 1,
    tur: "academic",
    academic: { g: { 1: { o: "1111111" } }, b: { 1: 20000 }, z: { "ia-g-1-2": { g: 20000, d: 0, k: "s" } } },
  });
  await page.goto("/app");
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("petek-defter-sayi")).toContainText("1 zorlandığın");
  await page.getByTestId("petek-defter").click();
  await expect(page.getByTestId("defter-sinav-ielts")).toHaveAttribute("aria-pressed", "true");
  const girdi = (id: string) => page.locator(`[data-testid="defter-girdi"][data-id="${id}"]`);
  await expect(girdi("ia-f01")).toContainText("Academic");
  await expect(girdi("ia-w-bunk")).toBeVisible();
  await expect(girdi("ia-d-1-1")).toContainText("Akademik dil");
  await expect(girdi("ia-g-1-2")).toContainText("Zorlandım");
  // Dosya 2'nin Oku'su bitmedi, Flower 2'ye başlanmadı.
  await expect(girdi("ia-f02")).toHaveCount(0);
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("1");
  await girdi("ia-f01").getByTestId("defter-zorlandim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("2");
  const ie = (await kayit(page)).sinav.ielts;
  expect(ie.academic.z["ia-f01"].k).toBe("m");
  expect(ie.z).toBeUndefined();
  // Zorlandıklarım: Öğrendim Academic kaydından çıkarır.
  await page.getByTestId("defter-zorlandiklarim").click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(2);
  await page
    .getByTestId("zor-girdi")
    .filter({ hasText: d1.dosya_turu.maddeler[1]!.cumle })
    .getByTestId("zor-ogrendim")
    .click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(1);
  await page.getByText("‹ Petek Defteri").click();
  // "Dosya 1 ›" Academic Dosyasını açar.
  await girdi("ia-f01").getByTestId("defter-flower").click();
  await expect(page.getByTestId("ielts-dosya")).toBeVisible();
  expect(hatalar).toEqual([]);
});
