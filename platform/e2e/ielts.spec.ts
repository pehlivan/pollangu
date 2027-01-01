import { expect, test, type Page } from "@playwright/test";
import veri from "../icerik/ielts/sahneler.json" with { type: "json" };

type Soru = { tip: string; dogru: string; kabul?: string[] };
const s1 = veri.sahneler[0]!;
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

const kayit = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));

/** Başlangıç IELTS ilerlemesi (ilk giriş geçilmiş). */
const baslangic = (page: Page, ielts: object) =>
  page.addInitScript((i) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    if (!k.sinav)
      localStorage.setItem("pollangu", JSON.stringify({ ...k, sinav: { ielts: { i: 1, tur: "gt", ...i } } }));
  }, ielts);

async function dogruCevapla(page: Page, sorular: Soru[]) {
  for (let i = 0; i < sorular.length; i++) {
    const q = sorular[i]!;
    const kutu = page.getByTestId(`ielts-soru-${i}`);
    if (q.tip === "tamamlama") await kutu.getByTestId("ielts-bosluk").fill(q.kabul![0]!);
    else await kutu.locator(`.sb-sik[data-sik="${q.dogru}"]`).click();
  }
  await page.getByTestId("ielts-kontrol").click();
}

test("ielts: derin bağlantı ilk giriş ekranını açar; hedef band kaydedilir; Sınavlar'da IELTS açık", async ({
  page,
}) => {
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await expect(page.getByTestId("ielts-bahcesi")).toBeVisible();
  await expect(page).toHaveURL(/\/app$/);
  const ilk = page.getByTestId("ielts-ilk-giris");
  await expect(ilk).toContainText("Bu bölüm General Training içindir");
  await page.getByTestId("ielts-hedef-6.5").click();
  await page.getByTestId("ielts-ilk-kaydet").click();
  await expect(page.getByTestId("ielts-hedef-satiri")).toContainText("6,5");
  await expect(page.getByTestId("ielts-band-yok")).toHaveText("Birkaç Sahne çalışınca tahminini gösteririz.");
  await expect(page.getByTestId("ielts-band")).toContainText("Pollangu tahminidir, resmi puan değildir");
  await expect(page.getByRole("heading", { name: "Taşınma ve ev" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "İş ve çalışma" })).toBeVisible();
  await expect(page.getByText("20 Sahne daha yakında")).toBeVisible();
  const k = await kayit(page);
  expect(k.sinav.ielts).toMatchObject({ i: 1, h: 6.5 });
  await page.getByText("‹ Sınavlar").click();
  await expect(page.getByTestId("sinav-ielts")).toContainText(
    "General Training · Academic · dört beceri · B1 ve üstü için",
  );
  await page.getByTestId("sinav-ielts").click();
  await expect(page.getByTestId("ielts-ilk-giris")).toHaveCount(0);
});

test("ielts: 'Şimdi değil' hedefsiz geçer", async ({ page }) => {
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-simdi-degil").click();
  await expect(page.getByTestId("ielts-siradaki")).toContainText("Sahne 1");
  const k = await kayit(page);
  expect(k.sinav.ielts).toEqual({ i: 1, tur: "gt" });
});

test("ielts: Oku hepsi doğru → kalıplar işaretlenir, sonuç yazılır, XP değişmez", async ({ page }) => {
  await baslangic(page, {});
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-devam").click();
  await expect(page.getByTestId("ielts-adim-dinle")).toBeDisabled();
  await page.getByTestId("ielts-adim-oku").click();
  await expect(page.locator("mark.tf-kalip")).toHaveCount(0);
  await expect(page.getByTestId("ielts-kontrol")).toBeDisabled();
  await dogruCevapla(page, s1.oku.sorular as Soru[]);
  await expect(page.getByTestId("ielts-oku-sonuc")).toContainText("6/6");
  await expect(page.locator("mark.tf-kalip").first()).toBeVisible();
  await page.getByTestId("ielts-sahneye-don").click();
  await expect(page.getByTestId("ielts-flower-1")).toBeEnabled();
  const k = await kayit(page);
  expect(k.xp).toBe(20);
  expect(k.sinav.ielts.g["1"].o).toBe("111111");
  expect(k.sinav.toefl).toBeUndefined();
});

test("ielts: kelime sınırı, neredeyse doğru ve TFNG ipucu", async ({ page }) => {
  await baslangic(page, {});
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-sahne-1").click();
  await page.getByTestId("ielts-adim-oku").click();
  const sorular = s1.oku.sorular as Soru[];
  const tamamlamalar = sorular.flatMap((q, i) => (q.tip === "tamamlama" ? [i] : []));
  for (let i = 0; i < sorular.length; i++) {
    const q = sorular[i]!;
    const kutu = page.getByTestId(`ielts-soru-${i}`);
    if (q.tip === "tamamlama") {
      // İlki sınırı aşar, ikincisi bir harf eksik.
      const deger =
        i === tamamlamalar[0] ? `on ${q.kabul![0]} only` : i === tamamlamalar[1] ? q.kabul![0]!.slice(0, -1) : "x";
      await kutu.getByTestId("ielts-bosluk").fill(deger);
    } else if (q.tip === "tfng") await kutu.locator(`.sb-sik:not([data-sik="${q.dogru}"])`).first().click();
    else await kutu.locator(`.sb-sik[data-sik="${q.dogru}"]`).click();
  }
  await page.getByTestId("ielts-kontrol").click();
  await expect(page.getByTestId("ielts-sinir-uyari").first()).toContainText("Kelime sınırını aştın: en fazla");
  if (tamamlamalar.length > 1)
    await expect(page.getByTestId("ielts-neredeyse").first()).toContainText("Sınavda yazım hatası yanlış sayılır.");
  await expect(page.getByTestId("ielts-tfng-ipucu")).toContainText("Not Given, metinde hiç yoktur");
  // Kelime sınırı (k) ve yazım hatası (y) Petek Defteri'nde Zorlandıklarım'a girer.
  const z = (await kayit(page)).sinav.ielts.z;
  expect(z[`i-c-1-o${tamamlamalar[0]}`]?.k).toBe("k");
  if (tamamlamalar.length > 1) expect(z[`i-c-1-o${tamamlamalar[1]}`]?.k).toBe("y");
});

test("ielts: Petek Defteri'nde IELTS girdileri, YDS / TOEFL / IELTS filtresi ve Zorlandıklarım", async ({ page }) => {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(e.message));
  const ilk = (s1.oku.sorular as Soru[]).findIndex((q) => q.tip === "tamamlama");
  await baslangic(page, {
    g: { 1: { o: "111111" } },
    b: { 1: 20000 },
    z: { [`i-c-1-o${ilk}`]: { g: 20000, d: 0, k: "y" }, "i-f02": { g: 20000, d: 0, k: "s" } },
  });
  await page.goto("/app");
  await page.getByTestId("nav-kovan").click();
  await expect(page.getByTestId("petek-defter-sayi")).toContainText("zorlandığın");
  await page.getByTestId("petek-defter").click();
  // YDS'ye başlanmadığı için IELTS seçili açılır; TOEFL henüz yakında.
  await expect(page.getByTestId("defter-sinav-ielts")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("defter-sinav-toefl")).toBeDisabled();
  await expect(page.locator('[data-testid="defter-girdi"][data-id="i-f01"]')).toBeVisible();
  await expect(page.locator('[data-testid="defter-girdi"][data-id="i-w-furnished-unfurnished"]')).toBeVisible();
  await expect(page.locator('[data-testid="defter-girdi"][data-id="i-n-1-3"]')).toBeVisible();
  await expect(page.locator(`[data-testid="defter-girdi"][data-id="i-c-1-o${ilk}"]`)).toContainText("Zorlandım");
  // i-f02 toplanmadı (Flower 2'ye başlanmadı) → listede ve sayıda yok.
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("1");
  // "Zorlandım" işareti IELTS ilerlemesine yazılır.
  await page.locator('[data-testid="defter-girdi"][data-id="i-f01"]').getByTestId("defter-zorlandim").click();
  await expect(page.getByTestId("defter-zor-sayi")).toHaveText("2");
  expect((await kayit(page)).sinav.ielts.z["i-f01"].k).toBe("m");
  expect((await kayit(page)).sinav.yds).toBeUndefined();
  // Zorlandıklarım: yazım hatası nedeni görünür; Öğrendim çıkarır.
  await page.getByTestId("defter-zorlandiklarim").click();
  const yazim = page.getByTestId("zor-girdi").filter({ hasText: "Neredeyse doğru: yazım hatası" });
  await expect(yazim).toHaveCount(1);
  await yazim.getByTestId("zor-ogrendim").click();
  await expect(page.getByTestId("zor-girdi")).toHaveCount(1);
  await page.getByText("‹ Petek Defteri").click();
  // YDS filtresi: YDS'ye başlanmadı → boş defter.
  await page.getByTestId("defter-sinav-yds").click();
  await expect(page.getByTestId("defter-bos")).toBeVisible();
  await expect(page.getByTestId("petek-defteri")).toContainText("Kovan · YDS kelime ve kalıpların");
  expect(hatalar).toEqual([]);
});

test("ielts: Flower Öğren ile açılır; TOEFL gibi dinlemesiz sekmeler", async ({ page }) => {
  await baslangic(page, { g: { 1: { o: "111111" } } });
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-sahne-1").click();
  await page.getByTestId("ielts-flower-1").click();
  await expect(page.getByTestId("ogren-adimi")).toBeVisible();
  await expect(page.getByTestId("ogren-cumle")).toHaveText(s1.flowers[0]!.yapraklar[0]!.tam);
  await expect(page.getByTestId("kalip-kurali")).toBeVisible();
  await expect(page.locator(".segm button")).toHaveText(["Öğren", "Okuma", "Yazma", "Konuşma"]);
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(w).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("ielts: Okuma'da 4. doğrudan sonra ara ekran; sıradaki beceri Yazma", async ({ page }) => {
  const f = s1.flowers[0]!;
  // Okuma'da 3 yaprak dolu: bir doğru daha 4'e tamamlar.
  await baslangic(page, {
    p: { [`0|Sahne 1|${f.kalip}`]: "00000000.22200000.00000000.00000000" },
    g: { 1: { o: "111111" } },
  });
  const cevap = new Map(f.yapraklar.map((y) => [y.turkce, y.kelime]));
  const tumu = (x: string) => new RegExp(`^${x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`);
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-sahne-1").click();
  await page.getByTestId("ielts-flower-1").click();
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
  await expect(page.getByTestId("toefl-ara")).toContainText("Okuma: 4 doğru!");
  await expect(page.getByTestId("toefl-sonraki-beceri")).toHaveText("Yazma adımına geç →");
  await page.getByTestId("toefl-sonraki-beceri").click();
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
});

test("ielts: Dinle → Görev (ton, yazma, Part 1–3) → Soru Turu → Sahne Turu → tamam", async ({ page }) => {
  await baslangic(page, { b: { 1: 1, 2: 1, 3: 1 }, g: { 1: { o: "111111" } } });
  await page.goto("/app?mod=kovan-ielts&tur=gt");
  await page.getByTestId("ielts-sahne-1").click();
  await page.getByTestId("ielts-adim-dinle").click();
  await expect(page.getByTestId("ielts-dinle-metni")).toHaveCount(0);
  await dogruCevapla(page, s1.dinle.sorular as Soru[]);
  await expect(page.getByTestId("ielts-dinle-sonuc")).toContainText("6/6");
  await expect(page.getByTestId("ielts-tuzaklar")).toBeVisible();
  await page.getByTestId("ielts-metni-goster").click();
  await expect(page.getByTestId("ielts-dinle-metni")).toBeVisible();
  await page.getByTestId("ielts-sahneye-don").click();

  await page.getByTestId("ielts-adim-gorev").click();
  await expect(page.getByTestId("ielts-geri-bildirim-al")).toHaveCount(0);
  await expect(page.getByTestId("ielts-yaz-yazi")).toHaveCount(0);
  await page.getByTestId("ielts-ton-Samimi").click();
  await expect(page.getByTestId("ielts-ton-aciklama")).toContainText("Dear Sir or Madam");
  await page.getByTestId("ielts-ton-Resmi").click();
  await expect(page.getByTestId("ielts-ton-karti")).toContainText("Yours faithfully");
  await expect(page.getByTestId("ielts-model")).toHaveCount(0);
  await page.getByTestId("ielts-yaz-yazi").fill(Array(60).fill("flat").join(" "));
  await expect(page.getByTestId("ielts-kelime")).toHaveText("60 kelime · en az 150");
  await page.getByTestId("ielts-model-goster").click();
  await expect(page.getByTestId("ielts-model")).toBeVisible();
  await page.getByTestId("ielts-yaz-bitir").click();

  for (let i = 0; i < 6; i++) {
    await page.getByTestId("ielts-konus-basla").click();
    if (i === 3) {
      await expect(page.getByTestId("ielts-konu-karti")).toContainText(s1.gorev.konus.part2.konu);
      await page.getByTestId("ielts-notlar").fill("near the sea");
      await page.getByTestId("ielts-hazirim").click();
    }
    await page.getByTestId("ielts-konus-yazi").fill("It is within walking distance of the station.");
    await page.getByTestId("ielts-konus-bitir").click();
    if (i === 3) await expect(page.getByTestId("ielts-biraz-daha")).toBeVisible();
    await page.getByTestId("ielts-konus-sonraki").click();
  }
  await expect(page.getByTestId("ielts-sahne")).toBeVisible();

  await page.getByTestId("ielts-adim-tur").click();
  for (const t of s1.soru_turu) {
    const o = on(t.harf_tamamla.metin);
    for (let i = 0; i < o.length; i++)
      await page.getByTestId(`ielts-harf-${i}`).fill(t.harf_tamamla.cevaplar[i]!.slice(o[i]!.length));
    await page.getByTestId("ielts-tur-kontrol").click();
    await expect(page.getByText("Doğru! 🌸")).toBeVisible();
    await page.getByTestId("ielts-devam-soru").click();
    const n = t.cumle_kur.parcalar.length;
    for (let i = n - 1; i >= 0; i--) await page.getByTestId(`ielts-parcacik-${i}`).click();
    await page.getByTestId("ielts-tur-kontrol").click();
    await page.getByTestId("ielts-devam-soru").click();
    await page.locator(`.sb-sik[data-sik="${t.cevabi_sec.dogru}"]`).click();
    await page.getByTestId("ielts-devam-soru").click();
  }
  const maddeler = s1.sahne_turu.maddeler;
  for (let j = 0; j < maddeler.length; j++)
    await page.getByTestId(`ielts-tur-yazi-${j}`).fill(maddeler[j]!.cevap.replace(/ /g, j === 1 ? "" : " "));
  await page.getByTestId("ielts-sahne-turu-kontrol").click();
  await expect(page.getByTestId("ielts-sahne-turu-sonuc")).toHaveText(`${maddeler.length}/${maddeler.length} doğru`);
  await page.getByTestId("ielts-sahne-turu-bitir").click();
  await expect(page.getByTestId("ielts-tur-ozet")).toContainText(`Sahne Turu ${maddeler.length}/${maddeler.length}`);
  const k = await kayit(page);
  expect(k.xp).toBe(20);
  const g = k.sinav.ielts.g["1"];
  expect(g.t).toBeGreaterThan(0);
  expect(g.l).toBe("111111");
  expect(Object.keys(k.sinav.ielts.z)).toContain("i-f01");
  await page.getByTestId("ielts-bahceye-don").click();
  await expect(page.getByTestId("ielts-siradaki")).toContainText("Sahne 2");
});
