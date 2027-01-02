import { expect, test, type Page } from "@playwright/test";
import trEn from "../icerik/tr-en.json" with { type: "json" };
import trAr from "../icerik/tr-ar.json" with { type: "json" };
import trRu from "../icerik/tr-ru.json" with { type: "json" };
import trDe from "../icerik/tr-de.json" with { type: "json" };
import trEs from "../icerik/tr-es.json" with { type: "json" };
import trFr from "../icerik/tr-fr.json" with { type: "json" };
import trIt from "../icerik/tr-it.json" with { type: "json" };
import enTr from "../icerik/en-tr.json" with { type: "json" };
import { grupBasligi, ilerlemeAnahtari, tamCumle } from "../src/lib/icerik/yardimci";
import { SEVIYE_TESTI, seviyeTestiSorulari } from "../src/lib/uygulama/seviyeTesti";
import { yavasParcalar } from "../src/lib/uygulama/okuma";
import { cicekAnahtari } from "../src/lib/ogrenme/cicekPuani";
import { gunNo } from "../src/lib/ogrenme/gunluk";

function hataTopla(page: Page) {
  const hatalar: string[] = [];
  page.on("pageerror", (e) => hatalar.push(`JS: ${e.message}`));
  page.on("response", (r) => {
    if (r.url().startsWith("http://localhost") && r.status() >= 400) hatalar.push(`${r.status()} ${r.url()}`);
  });
  return hatalar;
}

// Yapraklar çimende sürekli sallanır; hareketi azaltınca tıklamalar sabit öğeye gider.
// Tohum tanışması ayrı testlerde sınanır; öbür testlerde atlanır (bkz. lib/uygulama/tanisma.ts).
// Rozet kutlaması ders sonunda ekranı kaplar; rozet testleri dışında kendiliğinden kapatılır.
test.beforeEach(async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  if (!info.title.startsWith("rozet"))
    await page.addLocatorHandler(page.getByTestId("rozet-kutlama"), async (k) => {
      // Birden çok rozet sırayla gösterilir; hepsi kapanana kadar.
      while (await k.isVisible()) await k.getByRole("button", { name: /Devam|Sıradaki/ }).click();
    });
  // Yenilikler kartı daha önce çalışmış kullanıcıya açılışta çıkar; yalnız kendi testinde görünür.
  if (!info.title.startsWith("yenilik"))
    await page.addInitScript(() => {
      if (!localStorage.getItem("pl-yenilik-goruldu")) localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    });
  // Bahçe'deki "Ormana gir" kartı (testi yapılmamış kurs) seviye kartlarını iter; yalnız kendi testinde görünür.
  if (!info.title.startsWith("orman"))
    await page.addInitScript(() => {
      if (!localStorage.getItem("pl-orman-gizle"))
        localStorage.setItem(
          "pl-orman-gizle",
          JSON.stringify(["tr-en", "tr-es", "tr-de", "tr-fr", "tr-it", "tr-ar", "tr-ru", "en-tr"]),
        );
    });
  if (!info.title.startsWith("tanışma"))
    await page.addInitScript(() => {
      if (!localStorage.getItem("pl-tanisma")) localStorage.setItem("pl-tanisma", JSON.stringify({ "*": "test" }));
    });
});

/** Kalıp + Türkçe anlam → tam İngilizce cümle (ilk seviye). */
const cevaplar = new Map(
  trEn.seviyeler[0]!.kaliplar.flatMap((k) => k.ogeler.map((o) => [`${k.kalip}|${o.ceviri}`, `${k.kalip} ${o.kelime}`])),
);

test("misafir: dil seç, tohum çiçeğini yazarak tamamla, ilerleme kalıcı", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await expect(page.getByRole("heading", { name: "Dilini seç" })).toBeVisible();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();

  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  const yaprak = await page.locator(".crown-pin, .ccard").count();
  expect(yaprak).toBeGreaterThan(0);
  await expect(page.getByTestId("xp")).toHaveText("0");

  await page.getByRole("tab", { name: "Yazma" }).click();
  for (let i = 0; i < yaprak; i++) {
    const kalip = (await page.locator(".yaz-kalip").textContent())!.trim();
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    const cumle = cevaplar.get(`${kalip}|${tr}`);
    expect(cumle, `${kalip} / ${tr}`).toBeTruthy();
    // Kalıp kutuda hazır: yalnız yaprak yazmak yeter; tüm cümle de kabul edilir
    // (küçük harf ve noktalama farkı tolere edilir).
    const cevap = i % 2 === 0 ? cumle!.slice(kalip.length).trim() : `${cumle!.toLowerCase()}.`;
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevap);
    await page.getByRole("button", { name: "Kontrol et" }).click();
    // Yazma: yaprak başına 15 XP, arka arkaya her 3 doğruda +5 seri bonusu
    await expect(page.getByTestId("xp")).toHaveText(String((i + 1) * 15 + Math.floor((i + 1) / 3) * 5));
  }
  // İlk dakikalar: bitiş ekranı tebrikle birlikte XP'yi, yeni kelimeleri ve misafire hesap önerisini gösterir.
  const tebrik = page.getByTestId("ilk-tebrik");
  await expect(tebrik.getByRole("heading", { name: "Sen bir tohumsun" })).toBeVisible();
  await expect(page.getByTestId("ilk-kazanc")).toHaveText(`+${yaprak * 15 + Math.floor(yaprak / 3) * 5}`);
  await expect(page.getByTestId("ilerleme-kaydet").getByRole("link", { name: "İlerlemeni kaydet" })).toHaveAttribute(
    "href",
    "/giris?devam=/app&kayit=1",
  );
  await expect(page.getByText("İlerlemen şu an yalnız bu cihazda; hesap açarsan kaybolmaz.")).toBeVisible();
  await expect(page.getByTestId("ilk-profil")).toBeVisible();
  await page.getByTestId("ilk-sonra").click();
  await expect(page.getByTestId("seviyeler").getByRole("listitem")).toHaveCount(5);

  await page.reload();
  await expect(page.getByTestId("xp")).toHaveText(String(yaprak * 15 + Math.floor(yaprak / 3) * 5));
  await expect(page.getByTestId("seri")).toHaveText("1");
  expect(hatalar).toEqual([]);
});

test("rozet: ilk ders bitince İlk Işık kutlanır; profilde renkli, ayrıntıda kural ve tarih", async ({ page }) => {
  const hatalar = hataTopla(page);
  // Özel gün rozeti (ör. 31 Aralık'ta Yılbaşı Çiçeği) İlk Işık'ın önüne geçmesin: sıradan bir gün.
  await page.clock.setFixedTime(new Date("2026-10-14T09:00:00Z"));
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  const yaprak = await page.locator(".crown-pin, .ccard").count();
  await page.getByRole("tab", { name: "Yazma" }).click();
  let son = "";
  for (let i = 0; i < yaprak; i++) {
    const kalip = (await page.locator(".yaz-kalip").textContent())!.trim();
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    son = cevaplar.get(`${kalip}|${tr}`)!;
    await page.getByLabel(/Cümlenin devamını yaz/).fill(son.slice(kalip.length).trim());
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.getByTestId("xp")).toHaveText(String((i + 1) * 15 + Math.floor((i + 1) / 3) * 5));
  }
  const kutlama = page.getByTestId("rozet-kutlama");
  await expect(kutlama).toContainText("YENİ ROZET");
  await expect(kutlama.getByRole("heading")).toHaveText("İlk Işık");
  await expect(kutlama.locator("img")).toHaveAttribute("src", "/img/rozet/ilk-isik.svg");
  await kutlama.getByRole("button", { name: "Devam" }).click();
  await expect(kutlama).toBeHidden();
  await page.getByRole("button", { name: "Sonra" }).click();

  await page.getByRole("button", { name: "Profil" }).last().click();
  await expect(page.getByTestId("rozetler-ac")).toContainText("1");
  await page.getByTestId("rozetler-ac").click();
  await expect(page.getByTestId("rozet-toplam")).toHaveText("1");
  await expect(page.getByTestId("rozet-ilk-isik")).not.toHaveClass(/kilitli/);
  await expect(page.getByTestId("rozet-ilk-cicek")).toHaveClass(/kilitli/);
  await expect(page.getByTestId("rozet-seviye-tohum").locator("img")).toHaveAttribute(
    "src",
    "/img/rozet/seviye-tohum-1-kilitli.svg",
  );
  await page.getByTestId("rozet-ilk-isik").click();
  const ayrinti = page.getByRole("dialog", { name: "İlk Işık" });
  await expect(ayrinti).toContainText("İlk dersi bitirmek");
  await expect(ayrinti).toContainText("Kazandığın gün:");
  // Anı mührü: rozeti kazandıran dersin son cümlesi.
  await expect(ayrinti.getByTestId("ani-muhru")).toContainText(son);
  await ayrinti.getByRole("button", { name: "Tamam" }).click();
  await page.getByTestId("rozet-ilk-cicek").click();
  await expect(page.getByRole("dialog").getByTestId("ani-muhru")).toHaveCount(0);
  await page.getByRole("dialog").getByRole("button", { name: "Tamam" }).click();

  // Kayıt kalıcı; ikinci kez kutlanmaz.
  await page.reload();
  await expect(page.getByTestId("rozet-kutlama")).toHaveCount(0);
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(Object.keys(kayit.rozet.k)).toEqual(["ilk-isik"]);
  expect(hatalar).toEqual([]);
});

test("okuma: yanlış yaprak XP götürür, sonra doğru yarım XP verir; İngilizce I büyük harfle İ olmaz", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "en", done: {}, guest: 1, seeded: 1 }));
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  // Sekmeler öğrenme sırasında; çiçek dinlemeyle açılır
  await expect(page.getByRole("tab")).toHaveText(["Dinleme", "Okuma", "Yazma", "Konuşma"]);
  await expect(page.getByRole("tab", { name: "Dinleme" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Okuma" }).click();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const kalip = trEn.seviyeler[0]!.kaliplar[0]!;
  const dogru = kalip.ogeler.findIndex((o) => o.ceviri === tr);
  const yanlis = dogru === 0 ? 1 : 0;
  await page.locator(".crown-pin, .ccard").nth(yanlis).click();
  await expect(page.getByText("Bu değil, tekrar dene.")).toBeVisible();
  // Okuma 10 XP: yanlışta yarısı (5) düşer
  await expect(page.getByTestId("geri-xp")).toHaveText("−5 XP");
  await expect(page.getByTestId("xp")).toHaveText("15");
  // İkinci denemede doğru: yarım XP
  await page.locator(".crown-pin, .ccard").nth(dogru).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+5 XP");
  await expect(page.getByTestId("xp")).toHaveText("20");
  // Hedef dil öğeleri lang="en" taşır (İ/I kuralı)
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "en");
  const metin = await page.locator(".core-t").textContent();
  expect(metin).not.toContain("İ");
});

test("dinleme: doğru yaprakta Türkçe anlam üstte büyük, cümle altta küçük", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    const w = window as unknown as { __okunan: string[] };
    w.__okunan = [];
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        paused: false,
        speak(u: SpeechSynthesisUtterance) {
          w.__okunan.push(u.text);
          setTimeout(() => u.onend?.call(u, new Event("end") as never), 30);
        },
        cancel() {},
        pause() {},
        resume() {},
        getVoices: () => [],
        addEventListener() {},
        removeEventListener() {},
      },
    });
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await expect(page.getByRole("tab", { name: "Dinleme" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  const sonOkunan = () => page.evaluate(() => (window as unknown as { __okunan: string[] }).__okunan.at(-1) ?? "");
  await expect.poll(sonOkunan).not.toBe("");
  const okunan = await sonOkunan();
  const kalip = trEn.seviyeler[0]!.kaliplar[0]!;
  const dogru = kalip.ogeler.findIndex((o) => `${kalip.kalip} ${o.kelime}` === okunan);
  expect(dogru).toBeGreaterThanOrEqual(0);
  await page.locator(".crown-pin, .ccard").nth(dogru).click();
  const ok = page.locator(".fbox.ok");
  await expect(ok.getByTestId("geri-anlam")).toHaveText(kalip.ogeler[dogru]!.ceviri);
  await expect(ok.getByTestId("geri-anlam")).toHaveClass("ft");
  await expect(ok.getByTestId("geri-cumle")).toHaveText(okunan);
  await expect(ok.getByTestId("geri-cumle")).toHaveClass("fs");
  await expect(ok.getByTestId("geri-cumle")).toHaveAttribute("lang", "en");
  await expect(ok.getByTestId("geri-xp")).toHaveText("+5 XP");
  // Okuma kartı değişmez: cümle üstte büyük
  await page.getByRole("tab", { name: "Okuma" }).click();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  await page
    .locator(".crown-pin, .ccard")
    .nth(kalip.ogeler.findIndex((o) => o.ceviri === tr))
    .click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+10 XP");
  await expect(page.locator(".fbox.ok").getByTestId("geri-cumle")).toHaveClass("ft");
  await expect(page.locator(".fbox.ok").getByTestId("geri-anlam")).toHaveCount(0);
});

test("seviye testi: 15 soru kolaydan zora, 3 konuşma; doğru cevaplar Orman'ı açar", async ({ page }) => {
  // Mikrofon yerine sahte ses tanıyıcı: söylenecek cümleyi window.__soyle'den alır.
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1 }));
    const w = window as unknown as { __soyle: string; webkitSpeechRecognition: unknown; SpeechRecognition: unknown };
    class SahteTanima {
      lang = "";
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: (() => void) | null = null;
      start() {
        setTimeout(() => this.onresult?.({ results: [[{ transcript: w.__soyle }]] }), 50);
      }
    }
    w.SpeechRecognition = SahteTanima;
    w.webkitSpeechRecognition = SahteTanima;
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Ormana gir/ }).click();
  await page.getByRole("button", { name: "Teste başla →" }).click();
  const turler: string[] = [];
  for (let n = 0; n < SEVIYE_TESTI.length; n++) {
    const s = SEVIYE_TESTI[n]!;
    await expect(page.locator(".chip")).toHaveText(`${n + 1}/15`);
    turler.push(s.tur);
    if (s.tur === "secim") {
      await page.locator(".cw").getByText(s.secenekler[s.cevap]!, { exact: true }).click();
    } else if (s.tur === "yazma") {
      await page.getByLabel("Cümlen").fill(s.cevaplar[0]!);
      await page.getByRole("button", { name: "Kontrol et" }).click();
    } else {
      // Konuşma sorusunda kutuya yazılamaz; cümle ses tanımadan gelir.
      await expect(page.getByLabel("Cümlen")).toHaveAttribute("readonly", "");
      await page.evaluate((c) => ((window as unknown as { __soyle: string }).__soyle = c), s.cevaplar[0]!);
      await page.getByRole("button", { name: /Söyle/ }).click();
      await expect(page.getByLabel("Cümlen")).toHaveValue(s.cevaplar[0]!);
      await page.getByRole("button", { name: "Kontrol et" }).click();
    }
    await expect(page.locator(".fbox.ok")).toBeVisible();
  }
  expect(turler.filter((t) => t === "konusma")).toHaveLength(3);
  await expect(page.getByText("Test tamamlandı")).toBeVisible();
  await expect(page.locator(".sonuc-puan")).toHaveText("15/15");
  await expect(page.getByRole("heading", { name: "Orman seviyesindesin!" })).toBeVisible();
  // Girişsiz misafire ikincil hesap önerisi.
  await expect(page.getByTestId("ilerleme-kaydet").getByRole("link")).toHaveAttribute(
    "href",
    "/giris?devam=/app&kayit=1",
  );
  // Sonuçtan doğrudan seviyedeki (Orman) ilk açık çiçek açılır, Bahçe'ye uğramaz.
  await page.getByRole("button", { name: "Yolculuğuma başla →" }).click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect(page.getByTestId("seviyeler")).toHaveCount(0);
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.placementLevel).toBe(4);
  expect(kayit.placementScore).toBe(15);
});

test("seviye testi: yalnız seçim soruları doğruysa hiçbir seviye açılmaz", async ({ page }) => {
  test.setTimeout(60_000); // yanlış cevaplarda doğru cümle daha uzun gösterilir
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1 }));
    // Ses tanıma yokmuş gibi: konuşma sorusunda yazmaya izin verilir.
    Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined });
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Ormana gir/ }).click();
  await page.getByRole("button", { name: "Teste başla →" }).click();
  for (let n = 0; n < SEVIYE_TESTI.length; n++) {
    const s = SEVIYE_TESTI[n]!;
    await expect(page.locator(".chip")).toHaveText(`${n + 1}/15`);
    if (s.tur === "secim") {
      await page.locator(".cw").getByText(s.secenekler[s.cevap]!, { exact: true }).click();
    } else {
      // Yazılabiliyorsa yanlış yaz; konuşmada ses tanıma yoksa kutu yazmaya açıktır.
      await page.getByLabel("Cümlen").fill("I do not know");
      await page.getByRole("button", { name: "Kontrol et" }).click();
    }
    await expect(page.locator(".fbox.ok, .fbox.no")).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Tohum seviyesindesin!" })).toBeVisible();
});

// Öbür dillerin "Ormana gir" testleri (icerik/seviye-testi): her soruya doğru cevap → 15/15, Orman.
for (const [ana, hedef] of [
  ["tr", "es"],
  ["tr", "ru"],
  ["tr", "ar"],
  ["en", "tr"],
] as const) {
  test(`seviye testi ${ana}>${hedef}: hepsi doğru → 15/15, Orman açılır`, async ({ page }) => {
    test.setTimeout(90_000);
    const sorular = seviyeTestiSorulari(ana, hedef)!;
    const en = ana === "en";
    await page.addInitScript(
      ([lang, native]) => {
        if (!localStorage.getItem("pollangu"))
          localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang, native, done: {}, guest: 1 }));
        // Ses tanıma yokmuş gibi: konuşma sorusunda yazmaya izin verilir.
        Object.assign(window, { SpeechRecognition: undefined, webkitSpeechRecognition: undefined });
      },
      [hedef, ana],
    );
    await page.goto("/app");
    await page.getByRole("button", { name: en ? "Continue" : "Devam et" }).click();
    await page.getByRole("button", { name: en ? /Into the forest/ : /Ormana gir/ }).click();
    await page.getByRole("button", { name: en ? "Start the test →" : "Teste başla →" }).click();
    for (let n = 0; n < sorular.length; n++) {
      const s = sorular[n]!;
      await expect(page.locator(".chip")).toHaveText(`${n + 1}/15`);
      await expect(page.getByTestId("test-hedef")).toHaveText(s.tr);
      if (s.tur === "secim") {
        await page.locator(".cw").getByText(s.secenekler[s.cevap]!, { exact: true }).click();
      } else {
        // Yalnız devamını yazmak yeter (kalıp yazılmadan).
        await page.getByLabel(en ? "Your sentence" : "Cümlen").fill(s.gizli!);
        await page.getByRole("button", { name: en ? "Check" : "Kontrol et" }).click();
      }
      await expect(page.locator(".fbox.ok")).toBeVisible();
      if (s.okunus) await expect(page.getByTestId("test-okunus")).toHaveText(s.okunus);
    }
    await expect(page.locator(".sonuc-puan")).toHaveText("15/15");
    const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
    expect(kayit.placementLevel).toBe(4);
  });
}

test("seviye testi tr>ru: ekran klavyesiyle yazılır, yanlışta doğru cümle ve açıklama", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "ru", done: {}, guest: 1 }));
  });
  const s = seviyeTestiSorulari("tr", "ru")!;
  await page.goto("/app");
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Ormana gir/ }).click();
  await page.getByRole("button", { name: "Teste başla →" }).click();
  const ilk = s[0]!;
  if (ilk.tur !== "secim") throw new Error("ilk soru seçim olmalı");
  await page.locator(".cw").getByText(ilk.secenekler[ilk.cevap]!, { exact: true }).click();
  await expect(page.locator(".chip")).toHaveText("2/15");
  await page.locator(".cw").first().click();
  await expect(page.locator(".chip")).toHaveText("3/15");
  // Yazma sorusu: ekran klavyesi açık, harfle yazılır.
  const kutu = page.getByLabel("Cümlen");
  const klavye = page.getByTestId("ekran-klavyesi");
  await expect(klavye).toBeVisible();
  await klavye.getByRole("button", { name: "м", exact: true }).click();
  await expect(kutu).toHaveValue("м");
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.locator(".fbox.no")).toBeVisible();
  await expect(page.locator(".fbox.no .ft")).toHaveText(s[2]!.cumle!);
});

test("sayfa çevirileri taşımaz, seviye içeriği ayrıca yüklenir", async ({ request }) => {
  const html = await (await request.get("/app")).text();
  expect(html).not.toContain("Ben bir öğrenciyim");
  const seviye = await (await request.get("/icerik/tr-en/0")).json();
  expect(seviye.kaliplar[0].ogeler[0].ceviri).toBe("Ben bir öğrenciyim");
  expect((await request.get("/icerik/tr-en/9")).status()).toBe(404);
});

test("profil formu hatalı alanları gösterir, geçerli profili kaydeder", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await page.getByRole("button", { name: "Profil oluştur" }).click();
  await page.getByLabel("Kullanıcı adı").fill("A");
  await page.getByLabel("Yaş").fill("12a");
  await page.getByLabel("Meslek").fill("Dev3");
  await page.getByRole("button", { name: "Hoş geldin!" }).click();
  await expect(page.locator(".fb[role=alert]")).toHaveCount(3);
  await page.getByLabel("Kullanıcı adı").fill("  Ayşe   Nur ");
  await page.getByLabel("Yaş").fill("25");
  await page.getByLabel("Meslek").fill("Öğretmen");
  await page.getByRole("button", { name: "Hoş geldin!" }).click();
  await expect(page.getByRole("heading", { name: /Merhaba, Ayşe Nur!/ })).toBeVisible();
  await page.getByRole("button", { name: "Profil", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ayşe Nur" })).toBeVisible();
  await expect(page.getByText("25 yaş · Öğretmen")).toBeVisible();
});

test("menü Kovan · Bugün · Bahçe · Lig · Profil; Bugün günlük hedefi gösterir ve kaldığın yere götürür", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
  });
  await page.goto("/app");
  const menu = page.locator(".uyg-nav");
  await expect(menu.getByRole("button")).toHaveText(["Kovan", "Bugün", "Bahçe", "Lig", "Profil"]);
  await expect(page.getByTestId("seviyeler")).toBeVisible();
  await menu.getByRole("button", { name: "Bugün" }).click();
  await expect(page.getByTestId("gunluk")).toHaveText("0 / 24 yaprak");
  // Günlük görevler hep var; Bahçe sözü ilk çiçek açılmadan çıkmaz.
  await expect(page.getByTestId("gorev")).toHaveCount(3);
  await expect(page.getByTestId("gorev-topla")).toHaveCount(0);
  await expect(page.getByTestId("soz-karti")).toHaveCount(0);
  await page.getByRole("button", { name: "Çiçeğe başla" }).click();
  await expect(page.getByTestId("hedef")).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("Bugün: günlük 3 görevin ödülü toplanır (+5, üçü +10); ilk çiçekten sonra Bahçe sözü verilir", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const kalip = trEn.seviyeler[0]!.kaliplar[0]!;
  const anahtarlar = kalip.ogeler.map((o) => ilerlemeAnahtari(0, kalip, o));
  await page.goto("/app");
  const gun = await page.evaluate(() => {
    const [y, a, g] = new Date().toLocaleDateString("sv-SE").split("-").map(Number);
    return Math.round(Date.UTC(y!, a! - 1, g!) / 864e5);
  });
  const bol = [9, 0, 0, 0, 2, 60];
  await page.evaluate(
    ({ anahtarlar, gun, puan, bol }) =>
      localStorage.setItem(
        "pollangu",
        JSON.stringify({
          xp: 100,
          lang: "en",
          guest: 1,
          seeded: 1,
          done: Object.fromEntries(anahtarlar.map((k) => [k, gun])),
          puan: { [puan]: "22222222.22222222.22222222.22222222" },
          istat: { [gun]: { x: 100, b: { "0l": bol, "0r": bol, "0w": bol, "0s": bol } } },
        }),
      ),
    { anahtarlar, gun, puan: `0|${kalip.grup}|${kalip.kalip}`, bol },
  );
  await page.reload();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.getByTestId("gorev")).toHaveCount(3);
  const topla = page.getByTestId("gorev-topla");
  await expect(topla).toHaveCount(3);
  await topla.first().click();
  await expect(page.getByTestId("xp")).toHaveText("105");
  await expect(topla).toHaveCount(2);
  await topla.first().click();
  await topla.first().click();
  await expect(page.getByTestId("gorev-hepsi")).toBeVisible();
  await expect(page.getByTestId("xp")).toHaveText("125");
  // Bahçe sözü: 7 gün seçilir; bugün sulandığı için 1. gün tutuldu.
  await expect(page.getByTestId("soz-karti")).toBeVisible();
  await page.getByTestId("soz-sec-7").click();
  await expect(page.getByTestId("soz-durum")).toHaveText("1. gün • 1/7 gün tutuldu");
  await expect(page.getByTestId("soz-sec-14")).toHaveCount(0);
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.rozet.z).toEqual({ n: 7, b: gun });
  expect(kayit.rozet.g).toEqual({ d: gun, a: 15 });
  // Yeniden yükleyince ödül yeniden alınmaz.
  await page.reload();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.getByTestId("gorev-topla")).toHaveCount(0);
  await expect(page.getByTestId("xp")).toHaveText("125");
  expect(hatalar).toEqual([]);
});

test("Lig: misafir dağı ve kendi yerini görür, avatar seçer; giriş çağrısı var", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1, profile: { u: "Ayşe", j: "Doktor" } }),
      );
  });
  await page.goto("/app");
  await page.getByTestId("nav-lig").click();
  await expect(page.getByRole("heading", { name: "Zirvedeki çiçekler" })).toBeVisible();
  // Servis hesabı yok: liste boş, kullanıcı henüz listede değil ama giriş çağrısını görür.
  await expect(page.getByTestId("lig-durum")).toContainText("Henüz listede değilsin");
  await expect(page.getByRole("link", { name: /lige katıl/ })).toHaveAttribute("href", "/giris?devam=/app");
  await page.getByRole("tab", { name: /Seri/ }).click();
  await expect(page.getByRole("tab", { name: /Seri/ })).toHaveAttribute("aria-selected", "true");
  // Meslekten önerilen avatar (Doktor); başka biri seçilince kalıcı olur.
  await page.getByRole("button", { name: "Avatarını değiştir" }).click();
  await expect(page.getByRole("dialog", { name: "Avatarını seç" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Doktor" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Aşçı" }).click();
  await page.getByRole("button", { name: "Tamam" }).click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!).lig)).toEqual({ a: "asci" });
  expect(hatalar).toEqual([]);
});

test.describe("telefon klavyesi", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true });

  test("yazarken hedef cümle, kutu ve düğme klavyenin üstünde birlikte görünür", async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    });
    await page.goto("/app");
    await page.getByTestId("seviyeler").getByRole("listitem").first().click();
    await page.locator(".gpcard").first().click();
    await page.getByRole("tab", { name: "Yazma" }).click();
    const kutu = page.getByRole("textbox", { name: /Cümlenin devamını yaz/ });
    await kutu.tap();
    await expect(page.locator("html")).toHaveClass(/klavye-acik/);
    // Klavye görünür alanı yarıya indirir
    await page.setViewportSize({ width: 390, height: 360 });
    await expect(page.locator(".uyg-nav")).toBeHidden();
    for (const o of [page.getByTestId("hedef"), kutu, page.getByRole("button", { name: "Kontrol et" })])
      await expect(o).toBeInViewport({ ratio: 1 });
    // Yanlış cevapta klavye açık kalır, geri bildirim de görünür
    await kutu.fill("wrong");
    await page.getByRole("button", { name: "Kontrol et" }).tap();
    await expect(page.getByText("Neredeyse! Bir kez daha dene.")).toBeInViewport();
    await expect(kutu).toBeFocused();
    // Kutudan çıkınca normal düzen döner
    await kutu.blur();
    await expect(page.locator("html")).not.toHaveClass(/klavye-acik/);
  });
});

test("Kelime Bahçem: tamamlanan çiçeğin kelimeleri profilde, kart, favori ve tekrar XP'yi değiştirmez", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const kelimeler = (await import("../icerik/kelimeler-tr-en.json", { with: { type: "json" } })).default;
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  const done = Object.fromEntries(ilk.ogeler.map((o) => [`0|${ilk.grup}|${ilk.kalip} ${o.kelime}`, 20400]));
  await page.goto("/app");
  await page.evaluate((k) => localStorage.setItem("pollangu", JSON.stringify(k)), {
    xp: 120,
    lang: "en",
    native: "tr",
    guest: 1,
    seeded: 1,
    profile: { u: "Ayşe" },
    done,
  });
  await page.reload();
  await page.getByRole("button", { name: "Profil" }).last().click();
  const beklenen = kelimeler.cicekler["0-0"]!.length;
  await expect(page.getByTestId("kelime-bahcem-ac")).toContainText(String(beklenen));
  await page.getByTestId("kelime-bahcem-ac").click();
  await expect(page.getByTestId("kelime-toplam")).toHaveText(String(beklenen));
  await expect(page.getByTestId("say-phrase")).toHaveText("1");

  await page.getByLabel("Kelime ara").fill("student");
  await expect(page.locator(".kb-kart")).toHaveCount(1);
  await page.locator(".kb-kart").click();
  const kart = page.getByRole("dialog");
  await expect(kart).toContainText("Noun — İsim");
  await expect(kart).toContainText("I am a student");
  await expect(kart).toContainText("Ben bir öğrenciyim");
  await expect(kart).toContainText("/ˈstudənt/");
  // Anlam, kelimeler.xlsx kaynağından gelir.
  await expect(kart).toContainText("öğrenci");
  await kart.getByRole("button", { name: "☆ Favorilere ekle" }).click();
  await kart.getByRole("radio", { name: /Öğrendim/ }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("say-favorite")).toHaveText("1");

  await page.reload();
  await page.getByRole("button", { name: "Profil" }).last().click();
  await page.getByTestId("kelime-bahcem-ac").click();
  await expect(page.getByTestId("say-favorite")).toHaveText("1");

  await page.getByRole("button", { name: /Tekrar et/ }).click();
  await page.getByRole("radio", { name: /Tüm kelimelerim/ }).click();
  await page.getByRole("button", { name: "Başla" }).click();
  await page.getByRole("button", { name: "Kartı çevir" }).click();
  await page.getByRole("button", { name: "Bildim" }).click();
  await page.getByRole("button", { name: /Devam/ }).click();
  await expect(page.getByTestId("xp")).toHaveText("120");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(Object.values(kayit.kelime).some((g) => (g as { r?: { d: number } }).r?.d === 1)).toBe(true);
  expect(kayit.kelime.student).toMatchObject({ f: 1, d: "b" });
  expect(hatalar).toEqual([]);
});

test("açılış: karşılama → Hemen başla doğrudan Dilini seç; ikincil düğme Hesabım var", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: /en güzel ormanımız/ })).toBeVisible();
  await expect(page.getByTestId("hesabim-var")).toHaveAttribute("href", "/giris?devam=/app");
  await expect(page.getByRole("button", { name: "Misafir olarak keşfet" })).toHaveCount(0);
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await expect(page.getByRole("heading", { name: "Dilini seç" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nasıl devam edelim?" })).toHaveCount(0);
  expect((await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!))).guest).toBe(1);
  expect(hatalar).toEqual([]);
});

test("konuşma: doğru cevap geri okunur, sıradaki cümlede mikrofon yine açılır ve tanır", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    const w = window as unknown as {
      __soyle: string;
      __okunan: string[];
      __mikrofon: number;
      webkitSpeechRecognition: unknown;
      SpeechRecognition: unknown;
    };
    w.__okunan = [];
    w.__mikrofon = 0;
    // Sahte ses: okunanları kaydeder (ses listesi boş: tarayıcının varsayılan sesi okur).
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        paused: false,
        speak(u: SpeechSynthesisUtterance) {
          w.__okunan.push(u.text);
          setTimeout(() => u.onend?.call(u, new Event("end") as never), 30);
        },
        cancel() {},
        pause() {},
        resume() {},
        getVoices: () => [],
        addEventListener() {},
        removeEventListener() {},
      },
    });
    // Safari gibi: sonuçtan sonra mikrofon kendiliğinden bırakılmaz; mikrofon meşgulken başlatılan
    // oturum hiç olay vermez (eskiden ikinci cümlede ekran "Dinliyorum…"da kalıyordu).
    const mikrofon: { sahibi: unknown } = { sahibi: null };
    class SahteTanima {
      lang = "";
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        if (mikrofon.sahibi) return;
        mikrofon.sahibi = this;
        w.__mikrofon++;
        setTimeout(() => this.onstart?.(), 10);
        setTimeout(() => mikrofon.sahibi === this && this.onresult?.({ results: [[{ transcript: w.__soyle }]] }), 50);
      }
      abort() {
        if (mikrofon.sahibi === this) mikrofon.sahibi = null;
        this.onend?.();
      }
    }
    w.SpeechRecognition = SahteTanima;
    w.webkitSpeechRecognition = SahteTanima;
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("tab", { name: "Konuşma" }).click();
  const okunanSayisi = () => page.evaluate(() => (window as unknown as { __okunan: string[] }).__okunan.length);
  const once = await okunanSayisi();
  for (let i = 0; i < 3; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    const cumle = [...cevaplar].find(([k]) => k.endsWith(`|${tr}`))![1];
    await page.evaluate((c) => ((window as unknown as { __soyle: string }).__soyle = c), cumle);
    await page.getByRole("button", { name: /Söyle/ }).click();
    await expect(page.locator(".fbox .ft")).toHaveText(cumle);
    await expect(page.locator(".fbox.ok")).toBeVisible();
    // Doğru cümle mikrofon bırakılınca (600 ms sonra) geri okunur; öğrenci dinleyip sonra söyler.
    await expect.poll(okunanSayisi).toBe(once + i + 1);
  }
  expect(await page.evaluate(() => (window as unknown as { __mikrofon: number }).__mikrofon)).toBe(3);
  // Doğru cevap hoparlörden geri okunur (öğrenci doğrusunu duyar); mikrofon yine her seferinde açılır.
  expect(await okunanSayisi()).toBe(once + 3);
  // Okuma beklerken hemen yeniden "Söyle": bekleyen okuma iptal edilir, mikrofonla çakışmaz.
  const soyle = async () => {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    const cumle = [...cevaplar].find(([k]) => k.endsWith(`|${tr}`))![1];
    await page.evaluate((c) => ((window as unknown as { __soyle: string }).__soyle = c), cumle);
    await page.getByRole("button", { name: /Söyle/ }).click();
    await expect(page.locator(".fbox .ft")).toHaveText(cumle);
  };
  await soyle();
  await soyle();
  await expect.poll(okunanSayisi).toBe(once + 4);
  await page.waitForTimeout(800);
  expect(await okunanSayisi()).toBe(once + 4);
  expect(hatalar).toEqual([]);
});

test("dinleme: doğru cevabın okunuşu bitmeden sıradaki cümle başlamaz, sesler üst üste binmez", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "en", done: {}, guest: 1, seeded: 1 }));
    // Sahte ses: her cümle 700 ms sürer; cancel() süreni "kesildi" diye bitirir.
    type Kayit = { metin: string; bas: number; son?: number; nasil?: "bitti" | "kesildi" };
    const kayitlar: Kayit[] = [];
    (window as unknown as { sesKaydi: Kayit[] }).sesKaydi = kayitlar;
    let suren: { u: SpeechSynthesisUtterance; k: Kayit; t: number } | null = null;
    const kapat = (nasil: "bitti" | "kesildi") => {
      if (!suren) return;
      const { u, k, t } = suren;
      suren = null;
      clearTimeout(t);
      k.son = performance.now();
      k.nasil = nasil;
      (nasil === "bitti" ? u.onend : u.onerror)?.call(u, new Event(nasil) as never);
    };
    const sahte = {
      get speaking() {
        return suren !== null;
      },
      pending: false,
      paused: false,
      speak(u: SpeechSynthesisUtterance) {
        if (suren) throw new Error("üst üste okuma: " + suren.k.metin + " + " + u.text);
        const k: Kayit = { metin: u.text, bas: performance.now() };
        kayitlar.push(k);
        suren = { u, k, t: window.setTimeout(() => kapat("bitti"), 700) };
      },
      cancel() {
        kapat("kesildi");
      },
      pause() {},
      resume() {},
      getVoices: () => [],
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "speechSynthesis", { value: sahte, configurable: true });
  });
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await expect(page.getByRole("tab", { name: "Dinleme" })).toHaveAttribute("aria-selected", "true");
  const kalip = trEn.seviyeler[0]!.kaliplar[0]!;
  const kayit = () =>
    page.evaluate(() => (window as unknown as { sesKaydi: { metin: string; nasil?: string }[] }).sesKaydi);

  for (let tur = 0; tur < 3; tur++) {
    // Sıradaki cümle kendiliğinden okunur
    await expect.poll(async () => (await kayit()).length).toBe(tur * 2 + 1);
    const okunan = (await kayit()).at(-1)!.metin;
    const i = kalip.ogeler.findIndex((o) => `${kalip.kalip} ${o.kelime}` === okunan);
    expect(i).toBeGreaterThanOrEqual(0);
    await page.locator(".crown-pin, .ccard").nth(i).click();
    // Doğru cevap okunur ve sonuna kadar biter; sonra sıradaki başlar
    await expect.poll(async () => (await kayit()).length).toBe(tur * 2 + 3);
    const k = await kayit();
    expect(k[tur * 2 + 1]).toMatchObject({ metin: okunan, nasil: "bitti" });
  }
  // Elle "Dinle": aynı cümle bir kez okunur, ardından kendiliğinden tekrar başlamaz
  const once = (await kayit()).length;
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  await page.waitForTimeout(1500);
  expect((await kayit()).length).toBe(once + 1);
  expect(hatalar).toEqual([]);
});

test("İspanyolca: dil seç, İspanyolca çiçeği yaz; dil değişince İngilizce ilerleme korunur", async ({ page }) => {
  const hatalar = hataTopla(page);
  // Gerçek bir İngilizce ilerleme anahtarı (geçersiz anahtarlar açılışta temizlenir).
  const enAnahtar = `0|${trEn.seviyeler[0]!.kaliplar[0]!.grup}|${trEn.seviyeler[0]!.kaliplar[0]!.kalip} ${trEn.seviyeler[0]!.kaliplar[0]!.ogeler[0]!.kelime}`;
  await page.addInitScript((a) => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 30, lang: "en", done: { [a]: 1 }, guest: 1, seeded: 1 }));
  }, enAnahtar);
  await page.goto("/app");
  await expect(page.getByTestId("seviyeler")).toBeVisible();
  // Profil → Dil değiştir → İspanyolca
  await page
    .getByRole("button", { name: /Profil/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Dil değiştir" }).click();
  await expect(page.getByRole("heading", { name: "Dilini seç" })).toBeVisible();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /İspanyolca/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();

  // İspanyolca bahçe: ilk çiçek İspanyolca kalıpla açılır, ilerleme sıfırdan
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await expect(page.locator(".gpcard").first()).toContainText("Soy");
  await page.locator(".gpcard").first().click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "es");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText("Soy");
  const kalip = trEs.seviyeler[0]!.kaliplar[0]!;
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  expect(oge).toBeTruthy();
  // Aksansız yazım da kabul (Turquía → turquia)
  await page.getByLabel(/Cümlenin devamını yaz/).fill(oge.kelime.normalize("NFD").replace(/[̀-ͯ]/g, ""));
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.lang).toBe("es");
  expect(Object.keys(kayit.done)).toEqual([`0|${kalip.grup}|${kalip.kalip} ${oge.kelime}`]);
  expect(kayit.kurslar.en.done).toEqual({ [enAnahtar]: 1 });

  // Geri İngilizce: İngilizce ilerleme geri gelir, İspanyolca saklanır
  await page.reload();
  await page
    .getByRole("button", { name: /Profil/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Dil değiştir" }).click();
  await page.getByRole("button", { name: /İspanyolca/ }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByTestId("seviyeler")).toBeVisible();
  const geri = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(geri.lang).toBe("en");
  expect(geri.done).toEqual({ [enAnahtar]: 1 });
  expect(Object.keys(geri.kurslar.es.done)).toHaveLength(1);
  expect(hatalar).toEqual([]);
});

test("İspanyolca yeni öğrenci: seviye testi önerilir", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /İspanyolca/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByRole("button", { name: /Tohum olarak başla/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Ormana gir/ })).toBeVisible();
});

test("Almanca: boşluklu kalıp (Ich … gern) çiçekte ve yazmada; yaprak parçaları ya da tüm cümle kabul", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const sv = trDe.seviyeler[0]!;
  const hedefK = 9; // "Ich … gern"
  // Önceki çiçekler dört beceriyle açmış olsun ("4 yaprak" kuralı).
  const done: Record<string, number> = {};
  const puan: Record<string, string> = {};
  sv.kaliplar.slice(0, hedefK).forEach((k) => {
    k.ogeler.forEach((o) => (done[ilerlemeAnahtari(0, k, o)] = 1));
    puan[cicekAnahtari(0, k)] = k.ogeler
      .map(() => "2")
      .join("")
      .concat(".")
      .repeat(4)
      .slice(0, -1);
  });
  await page.addInitScript(
    ([d, p]) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "de", done: d, puan: p, guest: 1, seeded: 1 }));
    },
    [done, puan] as const,
  );
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  const kart = page.locator(".gpcard").nth(hedefK);
  await expect(kart).toContainText("Ich … gern");
  await expect(kart).not.toContainText("gern …");
  await kart.click();
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "de");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText("Ich … gern");
  const kalip = sv.kaliplar[hedefK]!;
  const ogeBul = async () => {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    return kalip.ogeler.find((o) => o.ceviri === tr)!;
  };
  // 1) Yalnız boşluklara gelenler ("lese Bücher")
  const ilk = await ogeBul();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(ilk.kelime.replace(/ … /g, " "));
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.done[ilerlemeAnahtari(0, kalip, ilk)]).toBeTruthy();
  expect(ilerlemeAnahtari(0, kalip, ilk)).not.toContain("…");
  // 2) Tüm cümle
  await expect(page.getByTestId("hedef")).not.toHaveText(ilk.ceviri);
  const iki = await ogeBul();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(tamCumle(kalip, iki));
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  expect(hatalar).toEqual([]);
});

test("Fransızca: dil seç, Fransızca çiçeği yaz (aksansız da kabul), seviye testi önerilir", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /Fransızca/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByRole("button", { name: /Ormana gir/ })).toBeVisible();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  const kalip = trFr.seviyeler[0]!.kaliplar[0]!;
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "fr");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText(kalip.kalip);
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  expect(oge).toBeTruthy();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(oge.kelime.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.lang).toBe("fr");
  expect(Object.keys(kayit.done)).toEqual([`0|${kalip.grup}|${kalip.kalip} ${oge.kelime}`]);
  expect(hatalar).toEqual([]);
});

test("İtalyanca: dil seç, İtalyanca çiçeği yaz (aksansız da kabul), seviye testi önerilir", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /İtalyanca/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByRole("button", { name: /Ormana gir/ })).toBeVisible();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  const kalip = trIt.seviyeler[0]!.kaliplar[0]!;
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "it");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText(kalip.kalip);
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  expect(oge).toBeTruthy();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(oge.kelime.normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.lang).toBe("it");
  expect(Object.keys(kayit.done)).toEqual([`0|${kalip.grup}|${kalip.kalip} ${oge.kelime}`]);
  expect(hatalar).toEqual([]);
});

test("Arapça: sağdan sola, harekesiz yazım kabul, okunuş cümlenin altında, seviye testi önerilir", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /Arapça/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByRole("button", { name: /Ormana gir/ })).toBeVisible();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  const kalip = trAr.seviyeler[0]!.kaliplar[0]!;
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "ar");
  await expect(page.locator(".core-t")).toHaveCSS("direction", "rtl");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText(kalip.kalip);
  await expect(page.locator(".yaz-kutu")).toHaveAttribute("dir", "rtl");
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  expect(oge).toBeTruthy();
  // Harekesiz yazım da doğru (klavyede hareke yazmak zor).
  const harekesiz = oge.kelime.normalize("NFD").replace(/[\u064B-\u065F\u0670]/g, "");
  await page.getByLabel(/Cümlenin devamını yaz/).fill(harekesiz);
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  // Harekeler ekranda silinmez; okunuş cümlenin altında.
  await expect(page.locator(".fbox .ft")).toHaveText(`${kalip.kalip} ${oge.kelime}`);
  await expect(page.getByTestId("okunus")).toHaveText(oge.okunus!);
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.lang).toBe("ar");
  expect(Object.keys(kayit.done)).toEqual([`0|${kalip.grup}|${kalip.kalip} ${oge.kelime}`]);
  expect(hatalar).toEqual([]);
});

test("Arapça ekran klavyesi: tuşlarla ve bilgisayar klavyesiyle yazım, kapatma tercihi saklanır", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /Arapça/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  const kalip = trAr.seviyeler[0]!.kaliplar[0]!;
  // Göbekteki konu başlığı Türkçe (büyük harfte i → İ).
  await expect(page.locator(".core-s")).toHaveAttribute("lang", "tr");
  await page.getByRole("tab", { name: "Yazma" }).click();
  const klavye = page.getByTestId("ekran-klavyesi");
  await expect(klavye).toBeVisible();
  const kutu = page.getByLabel(/Cümlenin devamını yaz/);
  await expect(kutu).toHaveAttribute("inputmode", "none");

  // Ekrandaki tuşlarla harekesiz yaz.
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  const harfler = oge.kelime.normalize("NFC").replace(/[ً-ْٰـ]/g, "");
  for (const h of harfler) {
    if (h === " ") await klavye.getByRole("button", { name: "boşluk" }).click();
    else if (/\p{L}/u.test(h)) await klavye.getByRole("button", { name: h, exact: true }).click();
  }
  await expect(kutu).toBeFocused();
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");

  // Bilgisayar klavyesi: F → ب, Shift+H → أ; silme tuşu son harfi siler.
  await expect(kutu).toHaveValue("");
  await kutu.focus();
  await page.keyboard.press("KeyF");
  await page.keyboard.press("Shift+KeyH");
  await expect(kutu).toHaveValue("بأ");
  await klavye.getByRole("button", { name: "Sil" }).click();
  await expect(kutu).toHaveValue("ب");

  // Kapatınca telefon klavyesi kullanılabilir; tercih yeniden yüklemede korunur.
  await page.getByRole("button", { name: "⌨ Klavye" }).click();
  await expect(klavye).toHaveCount(0);
  await expect(kutu).not.toHaveAttribute("inputmode", "none");
  expect(await page.evaluate(() => localStorage.getItem("pl-ekran-klavyesi"))).toBe("0");
  await page.getByRole("button", { name: "⌨ Klavye" }).click();
  await expect(klavye).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("Latin alfabeli dillerde ekran klavyesi yok", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  await expect(page.getByTestId("ekran-klavyesi")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "⌨ Klavye" })).toHaveCount(0);
});

test("ses: cihazda dilin sesi yoksa nedeni yazılır; mikrofon hataları anlaşılır mesajla gösterilir", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "ar", done: {}, guest: 1, seeded: 1 }));
    // Yalnız İngilizce sesi olan bir bilgisayar.
    const okunan: string[] = [];
    (window as unknown as { okunan: string[] }).okunan = okunan;
    const sahte = {
      speaking: false,
      pending: false,
      paused: false,
      speak(u: SpeechSynthesisUtterance) {
        okunan.push(`${u.voice?.lang ?? "-"}:${u.text}`);
        setTimeout(() => u.onend?.call(u, new Event("end") as never), 10);
      },
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => [{ lang: "en-US", name: "English", localService: true, default: true, voiceURI: "en" }],
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "speechSynthesis", { value: sahte, configurable: true });
    // Mikrofon: önce açılır, sonra izin reddedilir.
    const w = window as unknown as { __hata: string; webkitSpeechRecognition: unknown; SpeechRecognition: unknown };
    w.__hata = "not-allowed";
    class SahteTanima {
      lang = "";
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => this.onstart?.(), 20);
        setTimeout(() => {
          this.onerror?.({ error: w.__hata });
          this.onend?.();
        }, 400);
      }
    }
    w.SpeechRecognition = SahteTanima;
    w.webkitSpeechRecognition = SahteTanima;
  });
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  await expect(page.locator(".fbox .fs")).toContainText("Arapça okuma sesi yüklü değil");
  expect(await page.evaluate(() => (window as unknown as { okunan: string[] }).okunan)).toEqual([]);

  await page.getByRole("tab", { name: "Konuşma" }).click();
  await page.getByRole("button", { name: /Söyle/ }).click();
  await expect(page.locator(".fbox .fs")).toHaveText("🎙️ Dinliyorum… şimdi söyle.");
  await expect(page.locator(".fbox .fs")).toContainText("Mikrofon izni kapalı");
  await page.evaluate(() => ((window as unknown as { __hata: string }).__hata = "no-speech"));
  await page.getByRole("button", { name: /Söyle/ }).click();
  await expect(page.locator(".fbox .fs")).toContainText("Ses duyulmadı");
  expect(hatalar).toEqual([]);
});

test("ses: dilin sesi varsa o ses açıkça seçilir", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "ar", done: {}, guest: 1, seeded: 1 }));
    const okunan: string[] = [];
    (window as unknown as { okunan: string[] }).okunan = okunan;
    const sahte = {
      speaking: false,
      pending: false,
      paused: false,
      speak(u: SpeechSynthesisUtterance) {
        okunan.push(u.voice?.lang ?? "-");
      },
      cancel() {},
      pause() {},
      resume() {},
      getVoices: () => [
        { lang: "en-US", name: "English", localService: true, default: true, voiceURI: "en" },
        { lang: "ar-EG", name: "Arabic", localService: true, default: false, voiceURI: "ar" },
      ],
      addEventListener() {},
      removeEventListener() {},
    };
    Object.defineProperty(window, "speechSynthesis", { value: sahte, configurable: true });
    // Gerçek SpeechSynthesisUtterance sahte ses nesnesini kabul etmez.
    class SahteSoz {
      text: string;
      lang = "";
      rate = 1;
      voice: { lang: string } | null = null;
      onend = null;
      onerror = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.assign(window, { SpeechSynthesisUtterance: SahteSoz });
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("button", { name: "Dinle", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { okunan: string[] }).okunan)).toEqual(["ar-EG"]);
});

test("Rusça: Kiril ekran klavyesiyle vurgusuz yazım kabul, vurgu işaretleri ekranda, okunuş cümlenin altında", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: /Rusça/ }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByRole("button", { name: /Ormana gir/ })).toBeVisible();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
  const kalip = trRu.seviyeler[0]!.kaliplar[0]!;
  await expect(page.locator(".core-t")).toHaveAttribute("lang", "ru");
  await expect(page.locator(".core-t")).toHaveCSS("direction", "ltr");
  await page.getByRole("tab", { name: "Yazma" }).click();
  await expect(page.locator(".yaz-kalip")).toHaveText(kalip.kalip);
  const klavye = page.getByTestId("ekran-klavyesi");
  await expect(klavye).toBeVisible();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = kalip.ogeler.find((o) => o.ceviri === tr)!;
  expect(oge).toBeTruthy();
  // Ekrandaki ЙЦУКЕН tuşlarıyla, vurgu işareti olmadan.
  const harfler = oge.kelime.toLowerCase().normalize("NFD").replace(/́/g, "").normalize("NFC");
  for (const h of harfler) {
    if (h === " ") await klavye.getByRole("button", { name: "boşluk" }).click();
    else if (/\p{L}/u.test(h)) await klavye.getByRole("button", { name: h, exact: true }).click();
  }
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("geri-xp")).toHaveText("+15 XP");
  // Vurgu işaretleri ekranda silinmez; okunuş cümlenin altında.
  await expect(page.locator(".fbox .ft")).toHaveText(`${kalip.kalip} ${oge.kelime}`);
  // Vurgulu büyük ünlü küçük ve kalın gösterilir (Türkçe küçültme: I → ı).
  await expect(page.getByTestId("okunus")).toHaveText(oge.okunus!.toLocaleLowerCase("tr"));
  // Bilgisayar klavyesi ЙЦУКЕН: F → а.
  const kutu = page.getByLabel(/Cümlenin devamını yaz/);
  await kutu.focus();
  await page.keyboard.press("KeyF");
  await expect(kutu).toHaveValue("а");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.lang).toBe("ru");
  expect(Object.keys(kayit.done)).toEqual([`0|${kalip.grup}|${kalip.kalip} ${oge.kelime}`]);
  expect(hatalar).toEqual([]);
});

/** Çiçek puanı: beceri başına 8 karakter (Dinleme.Okuma.Yazma.Konuşma). */
const puanMetni = (l: string, r: string, w: string, sp: string) => [l, r, w, sp].join(".");

test("çiçek puanı: 4. doğrudan sonra ara ekran; her beceride 4 doğru olmadan çiçek açmaz, eksikler gösterilir", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 0, lang: "en", done: {}, puan: p, guest: 1, seeded: 1, auto: false }),
        );
    },
    { [cicekAnahtari(0, ilk)]: puanMetni("22222222", "00000000", "00000000", "00000000") },
  );
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await expect(page.locator(".gpcard").nth(1)).toBeDisabled();
  await page.locator(".gpcard").first().click();
  // Dinleme yaprağı dolu: çiçek sıradaki beceri Okuma ile açılır
  await expect(page.getByRole("tab", { name: /Okuma/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tab", { name: /Dinleme/ })).toContainText("✓");
  const okumaCevapla = async (adet: number) => {
    for (let i = 0; i < adet; i++) {
      const tr = (await page.getByTestId("hedef").textContent())!.trim();
      const dogru = ilk.ogeler.findIndex((o) => o.ceviri === tr);
      await page.locator(".crown-pin, .ccard").nth(dogru).click();
      await expect(page.locator(".fbox.ok")).toBeVisible();
    }
  };
  await okumaCevapla(4);
  // 4. doğrudan sonra ara ekran: sıradaki beceri (Yazma) ya da devam.
  const ara = page.getByTestId("beceri-ara");
  await expect(ara).toContainText("Okuma: 4 doğru!");
  await expect(page.getByTestId("ara-sonraki-beceri")).toHaveText("Yazma adımına geç →");
  await expect(page.getByTestId("ara-sonraki-cicek")).toHaveCount(0);
  await page.getByTestId("ara-devam").click();
  await okumaCevapla(ilk.ogeler.length - 4);
  await expect(page.getByTestId("yapraklar")).toBeVisible({ timeout: 5000 });
  await expect(
    page.getByText("Çiçeğin açması için her beceride 4 doğru yeter. Eksik: Yazma 0/4, Konuşma 0/4.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByTestId("sonraki-kilitli")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Sonraki çiçek →" })).toHaveCount(0);
  await page.getByTestId("beceri-devam").click();
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("çiçek puanı: toplam 360'ı geçince çiçek tam açar (+20) ve sonraki çiçek açılır", async ({ page }) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  const tam = "22222222";
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 0, lang: "en", done: {}, puan: p, guest: 1, seeded: 1, auto: false }),
        );
    },
    // 40 + 80 + 0 + 120 = 240: henüz açmadı
    { [cicekAnahtari(0, ilk)]: puanMetni(tam, tam, "00000000", "22222200") },
  );
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await expect(page.locator(".gpcard").nth(1)).toBeDisabled();
  await page.locator(".gpcard").first().click();
  // Dolmamış ilk beceri Yazma: çiçek yazma kutusuyla açılır
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  let son = "";
  const yaz = async (adet: number) => {
    for (let i = 0; i < adet; i++) {
      const tr = (await page.getByTestId("hedef").textContent())!.trim();
      son = cevaplar.get(`${ilk.kalip}|${tr}`)!;
      await page.getByLabel(/Cümlenin devamını yaz/).fill(son);
      await page.getByRole("button", { name: "Kontrol et" }).click();
      await expect(page.locator(".fbox.ok")).toBeVisible();
    }
  };
  await yaz(4);
  // Yazma'nın 4. doğrusu: her beceride 4 doğru oldu, çiçek açtı; ara ekranda sonraki çiçek de var.
  await expect(page.getByTestId("beceri-ara")).toContainText("ÇİÇEK AÇTI!");
  await expect(page.getByTestId("ara-sonraki-cicek")).toBeVisible();
  await page.getByTestId("ara-devam").click();
  await yaz(ilk.ogeler.length - 4);
  await expect(page.getByTestId("tam-bonus")).toHaveText(/\+20 bonus XP/);
  await page.getByRole("button", { name: "Sonraki çiçek →" }).click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  // Bonus bir kez verilir: 8 × 15 + 2 seri bonusu (2 × 5) + 20
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.xp).toBe(8 * 15 + 2 * 5 + 20);
  expect(kayit.puan[cicekAnahtari(0, ilk)]).toMatch(/!$/);
  // Anı mührü: çiçeği tam açtıran cümle (sonuncusu) tarihiyle saklanır ve çiçek kartında görünür.
  expect(kayit.rozet.a[`c:en:${cicekAnahtari(0, ilk)}`]).toMatch(new RegExp(`^\\d{4}-\\d{2}-\\d{2}\\|en\\|`));
  expect(kayit.rozet.a[`c:en:${cicekAnahtari(0, ilk)}`].split("|").slice(2).join("|")).toBe(son);
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  const ani = page.locator(".gpcard").first().getByTestId("ani-muhru");
  await expect(ani).toContainText(son);
  await expect(ani.locator("q")).toHaveAttribute("lang", "en");
  await expect(page.locator(".gpcard").nth(1).getByTestId("ani-muhru")).toHaveCount(0);
  expect(hatalar).toEqual([]);
});

test("Kelime Bahçem: çiçek bitince '+N yeni kelime' ve tek seferlik tanıtım; Bugün ve Bahçe'de giriş, doğrudan tekrar", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  const tam = "22222222";
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 0, lang: "en", done: {}, puan: p, guest: 1, seeded: 1, auto: false }),
        );
    },
    // Dinleme ve Okuma dolu, Yazma ve Konuşma boş: çiçek henüz açmadı.
    { [cicekAnahtari(0, ilk)]: puanMetni(tam, tam, "00000000", "00000000") },
  );
  await page.goto("/app");
  // Bugün: henüz kelime yok.
  await page.getByTestId("nav-bugun").click();
  await expect(page.getByTestId("tazele-karti")).toContainText("Bahçen seni bekliyor");
  await page.getByTestId("nav-bahce").click();
  await expect(page.getByTestId("bahce-kelimelerim")).toContainText("0");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  const yaz = async (adet: number) => {
    for (let i = 0; i < adet; i++) {
      const tr = (await page.getByTestId("hedef").textContent())!.trim();
      await page.getByLabel(/Cümlenin devamını yaz/).fill(cevaplar.get(`${ilk.kalip}|${tr}`)!);
      await page.getByRole("button", { name: "Kontrol et" }).click();
      await expect(page.locator(".fbox.ok")).toBeVisible();
    }
  };
  await yaz(4);
  await expect(page.getByTestId("beceri-ara")).toContainText("ARA MOLA");
  await page.getByTestId("ara-devam").click();
  await yaz(ilk.ogeler.length - 4);
  // 8 yaprağın hepsi doldu (Konuşma eksik olsa da): kelimeler bahçeye geçer; ilk seferde tanıtım.
  const kart = page.getByTestId("cicek-kelimeleri");
  await expect(kart.getByTestId("yeni-kelime")).toContainText(/\+\d+ yeni kelime bahçene geçti/);
  await expect(kart.locator(".kb-cip.yeni").first()).toBeVisible();
  await expect(page.getByTestId("kelime-tanitim")).toBeVisible();
  if (process.env.EKRAN) await page.screenshot({ path: `${process.env.EKRAN}/cicek-acti.png`, fullPage: true });
  await page.getByRole("button", { name: "Anladım" }).click();
  await expect(page.getByTestId("kelime-tanitim")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("pl-kelime-tanitim"))).toBe("1");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  const sayi = Object.keys(kayit.kelime).length;
  expect(sayi).toBeGreaterThan(0);

  // Bugün: kelimeler bugün eklendi, tekrar yarın → "Kelimelerin taze"; Bahçe kutusunda sayı.
  await page.getByTestId("nav-bugun").click();
  await expect(page.getByTestId("tazele-karti")).toContainText("Kelimelerin taze");
  await page.getByTestId("nav-bahce").click();
  await expect(page.getByTestId("bahce-kelimelerim")).toContainText(String(sayi));
  await page.getByTestId("bahce-kelimelerim").click();
  await expect(page.getByTestId("kelime-toplam")).toHaveText(String(sayi));

  // Tekrar zamanı gelince: pembe sayı ve doğrudan tekrar.
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    for (const g of Object.values(k.kelime) as { i: number }[]) g.i -= 3;
    localStorage.setItem("pollangu", JSON.stringify(k));
  });
  await page.reload();
  await page.getByTestId("nav-bugun").click();
  await expect(page.getByTestId("tazele-sayi")).toHaveText(String(sayi));
  if (process.env.EKRAN) await page.screenshot({ path: `${process.env.EKRAN}/bugun-tazele.png`, fullPage: true });
  await page.getByTestId("tazele-karti").click();
  await expect(page.getByTestId("tekrar-soru")).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("çiçek puanı: bir beceri yarının altında olsa da toplam 280'i geçince sonraki çiçek açılır", async ({ page }) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  await page.addInitScript(
    (p) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 0, lang: "en", done: {}, puan: p, guest: 1, seeded: 1, auto: false, mode: "reading" }),
        );
    },
    // Dinleme 5 + Okuma 0 + Yazma 120 + Konuşma 120 = 245
    { [cicekAnahtari(0, ilk)]: puanMetni("20000000", "00000000", "22222222", "22222200") },
  );
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await expect(page.locator(".gpcard").nth(1)).toBeDisabled();
  await page.locator(".gpcard").first().click();
  await page.getByRole("tab", { name: /Okuma/ }).click();
  for (let i = 0; i < ilk.ogeler.length; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    const dogru = ilk.ogeler.findIndex((o) => o.ceviri === tr);
    await page.locator(".crown-pin, .ccard").nth(dogru).click();
    await expect(page.locator(".fbox.ok")).toBeVisible();
    if (i === 3) {
      // Okuma'nın 4. doğrusunda toplam 285: eski kuralla açtı (Dinleme 1/4 olsa da).
      await expect(page.getByTestId("beceri-ara")).toContainText("ÇİÇEK AÇTI!");
      await page.getByTestId("ara-devam").click();
    }
  }
  // 245 + 80 = 325 ≥ 280: Dinleme 5/40 olsa da çiçek açtı
  await expect(page.getByTestId("yapraklar")).toContainText("325/400");
  await expect(page.getByText("ÇİÇEK AÇTI!", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Sonraki çiçek →" }).click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("seviye testi sonrası: seviyeye kadar yalnız her bölümün ilk çiçeği açık", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1, placementLevel: 4 }),
      );
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").nth(2).click();
  const kaliplar = trEn.seviyeler[2]!.kaliplar;
  const kartlar = page.locator(".gpcard");
  await expect(kartlar).toHaveCount(kaliplar.length);
  for (let i = 0; i < kaliplar.length; i++) {
    const bolumBasi = i === 0 || grupBasligi(kaliplar[i - 1]!.grup) !== grupBasligi(kaliplar[i]!.grup);
    if (bolumBasi) await expect(kartlar.nth(i)).toBeEnabled();
    else await expect(kartlar.nth(i)).toBeDisabled();
  }
});

test("çiçek puanı: konuşma tanıma yoksa Konuşma yerine Yazma sayılır, çiçek yazmayla açar", async ({ page }) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  const tam = "22222222";
  await page.addInitScript(
    (p) => {
      // Firefox gibi: konuşma tanıma yok
      const w = window as unknown as Record<string, unknown>;
      delete w.webkitSpeechRecognition;
      delete w.SpeechRecognition;
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 0, lang: "en", done: {}, puan: p, guest: 1, seeded: 1, auto: false }),
        );
    },
    { [cicekAnahtari(0, ilk)]: puanMetni(tam, tam, "00000000", "00000000") },
  );
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await expect(page.getByLabel(/Cümlenin devamını yaz/)).toBeVisible();
  for (let i = 0; i < ilk.ogeler.length; i++) {
    const tr = (await page.getByTestId("hedef").textContent())!.trim();
    await page.getByLabel(/Cümlenin devamını yaz/).fill(cevaplar.get(`${ilk.kalip}|${tr}`)!);
    await page.getByRole("button", { name: "Kontrol et" }).click();
    await expect(page.locator(".fbox.ok")).toBeVisible();
    if (i === 3) {
      // Yazma'nın 4'ü Konuşma'nın yerine de sayılır: çiçek açtı.
      await expect(page.getByTestId("beceri-ara")).toContainText("ÇİÇEK AÇTI!");
      await page.getByTestId("ara-devam").click();
    }
  }
  await expect(page.getByTestId("yapraklar")).toContainText("(Yazma)");
  await expect(page.getByTestId("tam-bonus")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sonraki çiçek →" })).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("ders kartı simgesi: seviyenin bitkisi, açılan yaprak sayısına göre aşama", async ({ page }) => {
  const k0 = trEn.seviyeler[0]!.kaliplar[0]!;
  const k1 = trEn.seviyeler[0]!.kaliplar[1]!;
  const done: Record<string, number> = {};
  // 1. çiçekte 8 yaprak (4. aşama), 2. çiçekte 5 yaprak (3. aşama).
  k0.ogeler.forEach((o) => (done[ilerlemeAnahtari(0, k0, o)] = 1));
  k1.ogeler.slice(0, 5).forEach((o) => (done[ilerlemeAnahtari(0, k1, o)] = 1));
  await page.addInitScript((d) => {
    localStorage.setItem("pollangu", JSON.stringify({ xp: 100, lang: "en", done: d, guest: 1, seeded: 1 }));
  }, done);
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  const simgeler = page.getByTestId("ders-simgesi");
  await expect(simgeler.nth(0)).toHaveAttribute("src", "/img/ders/tohum-4.svg");
  await expect(simgeler.nth(1)).toHaveAttribute("src", "/img/ders/tohum-3.svg");
  // Kilitli kartta simge yerine kilit kalır.
  await expect(page.locator(".gpcard.lock").first().getByTestId("ders-simgesi")).toHaveCount(0);
  const kutu = await simgeler.nth(0).boundingBox();
  expect(kutu?.width).toBe(34);
  expect(await simgeler.nth(0).evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
});

/** Misafir olarak bir dil seçip Tohum'un ilk çiçeğine girer. */
async function tohumaGir(page: Page, dil: RegExp) {
  await page.goto("/app");
  await page.getByRole("button", { name: "Hemen başla" }).click();
  await page.getByRole("button", { name: /İngilizce/ }).click();
  await page.getByRole("button", { name: dil }).click();
  await page.getByRole("button", { name: "Devam et" }).click();
  await page.getByRole("button", { name: /Tohum olarak başla/ }).click();
}

test("tanışma: Rusça Flower 01 yapraklar dolu, okunuş önde; dokununca kart; 4'te Başla, 8/8'de Dinleme; tekrar girişte atlanır", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  await tohumaGir(page, /Rusça/);
  const kalip = trRu.seviyeler[0]!.kaliplar[0]!;
  await expect(page.getByRole("heading", { name: "Çiçeği tanı" })).toBeVisible();
  await expect(page.getByRole("tablist")).toHaveCount(0);
  const yapraklar = page.getByTestId("tanis-yaprak");
  await expect(yapraklar).toHaveCount(8);
  // Okunuş önde: vurgulu ünlü küçük ve kalın (uçİtel → uç<b>i</b>tel)
  const ikinci = yapraklar.nth(1);
  await expect(ikinci.locator(".om-okunus")).toHaveText("uçitel");
  await expect(ikinci.locator(".om-okunus b")).toHaveText("i");
  await expect(ikinci).toHaveAttribute("aria-label", `${kalip.ogeler[1]!.kelime}, uçİtel, ${kalip.ogeler[1]!.ceviri}`);
  await expect(page.getByTestId("tanis-kart")).toHaveCount(0);
  await yapraklar.nth(2).click();
  const kart = page.getByTestId("tanis-kart");
  await expect(kart.locator(".ft")).toHaveText(`${kalip.kalip} ${kalip.ogeler[2]!.kelime}`);
  await expect(kart.getByTestId("okunus")).toHaveText("ya iz turtsıi");
  await expect(kart.getByTestId("okunus").locator("b")).toHaveText("u");
  await expect(kart).toContainText(kalip.ogeler[2]!.ceviri);
  await expect(kart.getByTestId("harf-damlasi")).toHaveText("Р = r · В = v");
  // 4 yaprak dinlenince göbek "Başla" olur
  for (const i of [0, 1, 3]) await yapraklar.nth(i).click();
  await expect(page.getByTestId("gobek")).toContainText("Başla", { timeout: 5000 });
  for (const i of [4, 5, 6, 7]) await yapraklar.nth(i).click();
  // 8/8: yapraklar kapanır, Dinleme başlar
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("tab", { name: /Dinleme/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".rbadge")).toContainText("0 / 8 Yaprak Doldu");
  const kayit = await page.evaluate(() => ({
    k: JSON.parse(localStorage.getItem("pollangu")!),
    t: JSON.parse(localStorage.getItem("pl-tanisma")!),
  }));
  expect(kayit.k.xp).toBe(0);
  expect(Object.keys(kayit.t.ru)).toEqual([cicekAnahtari(0, kalip)]);
  // Göbek tanışma görünümünü açar ve kapatır (XP yok)
  await page.getByTestId("gobek").click();
  await expect(page.getByRole("heading", { name: "Çiçeği tanı" })).toBeVisible();
  await page.getByTestId("tanis-yaprak").first().click();
  await page.getByTestId("gobek").click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  // Tekrar giriş: tanışma atlanır
  await page.getByRole("button", { name: "Bahçe", exact: true }).last().click();
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!).xp)).toBe(0);
  expect(hatalar).toEqual([]);
});

test("tanışma: Arapça yazı sağdan sola, okunuş ayrı satırda soldan sağa", async ({ page }) => {
  const hatalar = hataTopla(page);
  await tohumaGir(page, /Arapça/);
  const kalip = trAr.seviyeler[0]!.kaliplar[0]!;
  const yaprak = page.getByTestId("tanis-yaprak").first();
  await expect(yaprak.locator(".om-okunus")).toHaveText((kalip.ogeler[0] as { kelimeOkunus?: string }).kelimeOkunus!);
  await yaprak.click();
  const kart = page.getByTestId("tanis-kart");
  await expect(kart.locator(".ft")).toHaveCSS("direction", "rtl");
  await expect(kart.getByTestId("okunus")).toHaveText(kalip.ogeler[0]!.okunus!);
  await expect(kart.getByTestId("okunus")).toHaveCSS("direction", "ltr");
  expect(hatalar).toEqual([]);
});

test("tanışma: İspanyolcada tanışma ve okunuş yok, çiçek doğrudan Dinleme ile başlar", async ({ page }) => {
  const hatalar = hataTopla(page);
  await tohumaGir(page, /İspanyolca/);
  await expect(page.getByRole("heading", { name: "Fill the flower" })).toBeVisible();
  await expect(page.getByTestId("tanis-yaprak")).toHaveCount(0);
  await expect(page.locator(".om-okunus")).toHaveCount(0);
  await expect(page.getByTestId("gobek")).toHaveCount(0);
  expect(hatalar).toEqual([]);
});

test("yenilik: eski öğrenciye son duyuru açılışta bir kez çıkar, Profil'den tekrar açılır", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "en", done: {}, guest: 1, seeded: 1 }));
  });
  await page.goto("/app");
  const kart = page.getByTestId("yenilik-karti");
  await expect(kart).toBeVisible();
  await expect(kart.getByRole("listitem").first()).toBeVisible();
  await kart.getByRole("button").click();
  await expect(kart).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("seviyeler")).toBeVisible();
  await expect(kart).toHaveCount(0);
  await page.getByTestId("nav-profil").click();
  await page.getByTestId("yenilikler-ac").click();
  await expect(kart).toBeVisible();
});

test("yenilik: hiç çalışmamış yeni kullanıcıya gösterilmez", async ({ page }) => {
  await page.goto("/app");
  await page.waitForTimeout(800);
  await expect(page.getByTestId("yenilik-karti")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("pl-yenilik-goruldu"))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test("İstatistiklerim: haftalık özet, 7 günlük XP ve en zayıf beceri profilde", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.evaluate(() => {
    const d = new Date();
    const bugun = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    localStorage.setItem(
      "pollangu",
      JSON.stringify({
        xp: 300,
        lang: "en",
        guest: 1,
        seeded: 1,
        done: {},
        // Okuma 4/14 ile en zayıf; dinleme 12/12.
        istat: { [bugun]: { x: 120, b: { "0l": [12, 0, 0, 0, 0, 300], "0r": [4, 8, 2, 0, 0, 120] } } },
      }),
    );
  });
  await page.reload();
  await page.getByRole("button", { name: "Profil" }).last().click();
  await expect(page.getByTestId("istatistik-ac")).toContainText("120");
  await page.getByTestId("istatistik-ac").click();
  await expect(page.getByTestId("ist-manset")).toContainText("Bu hafta 16 doğru cevap verdin");
  await expect(page.getByTestId("ist-zayif")).toContainText("Okuma");
  await expect(page.getByTitle(/: 120 XP$/)).toBeVisible();
  await page.getByRole("button", { name: "Profile dön" }).click();
  await expect(page.getByTestId("istatistik-ac")).toBeVisible();
  expect(hatalar).toEqual([]);
});

test("konuşma geri bildirimi: tutmayan kelime işaretlenir, 🐢 cümleyi yavaş okur", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, guest: 1, seeded: 1 }));
    const w = window as unknown as {
      __soyle: string;
      __okunan: { metin: string; hiz: number }[];
      webkitSpeechRecognition: unknown;
      SpeechRecognition: unknown;
    };
    w.__okunan = [];
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        paused: false,
        speak(u: SpeechSynthesisUtterance) {
          w.__okunan.push({ metin: u.text, hiz: u.rate });
          setTimeout(() => u.onend?.call(u, new Event("end") as never), 30);
        },
        cancel() {},
        pause() {},
        resume() {},
        getVoices: () => [],
        addEventListener() {},
        removeEventListener() {},
      },
    });
    class SahteTanima {
      lang = "";
      maxAlternatives = 1;
      onresult: ((e: unknown) => void) | null = null;
      onerror: (() => void) | null = null;
      onend: (() => void) | null = null;
      onstart: (() => void) | null = null;
      start() {
        setTimeout(() => this.onstart?.(), 10);
        setTimeout(() => this.onresult?.({ results: [[{ transcript: w.__soyle }]] }), 50);
      }
      abort() {
        this.onend?.();
      }
    }
    w.SpeechRecognition = SahteTanima;
    w.webkitSpeechRecognition = SahteTanima;
  });
  await page.goto("/app");
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("tab", { name: "Konuşma" }).click();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  const cumle = [...cevaplar].find(([k]) => k.endsWith(`|${tr}`))![1];
  const kelimeler = cumle.split(" ");
  // Son kelime yerine bambaşka bir kelime duyuldu.
  const duyulan = [...kelimeler.slice(0, -1), "zebra"].join(" ");
  await page.evaluate((c) => ((window as unknown as { __soyle: string }).__soyle = c), duyulan);
  await page.getByRole("button", { name: /Söyle/ }).click();
  const fark = page.getByTestId("konusma-fark");
  await expect(fark).toBeVisible();
  await expect(fark.locator(".tutmadi")).toHaveText([kelimeler.at(-1)!]);
  await expect(page.locator(".fbox.no .fs")).toContainText("Duyduğum: “" + duyulan);

  // Yavaş dinleme: cümle ikişer üçer kelimelik gruplarla, düşük hızla okunur.
  const once = await page.evaluate(() => (window as unknown as { __okunan: unknown[] }).__okunan.length);
  await page.getByRole("button", { name: "Yavaş dinle" }).click();
  const okunan = () =>
    page.evaluate((n) => (window as unknown as { __okunan: { metin: string; hiz: number }[] }).__okunan.slice(n), once);
  await expect.poll(async () => (await okunan()).map((o) => o.metin)).toEqual(yavasParcalar(cumle));
  for (const o of await okunan()) expect(o.hiz).toBeCloseTo(0.75);
  expect(hatalar).toEqual([]);
});

test("solan çiçekler: 10 gün sulanmayan çiçek susar, Bugün'den sulanınca canlanır", async ({ page }) => {
  const hatalar = hataTopla(page);
  const ilk = trEn.seviyeler[0]!.kaliplar[0]!;
  await page.goto("/app");
  await page.evaluate((ilk) => {
    const d = new Date();
    const bugun = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    const done = Object.fromEntries(ilk.ogeler.map((o) => [`0|${ilk.grup}|${ilk.kalip} ${o.kelime}`, bugun - 10]));
    localStorage.setItem("pollangu", JSON.stringify({ xp: 200, lang: "en", guest: 1, seeded: 1, done }));
  }, ilk);
  await page.reload();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  const kart = page.getByTestId("susayan-cicek");
  await expect(kart).toContainText("BİR ÇİÇEĞİN SUSADI");
  await expect(kart).toContainText("10 gündür");
  await page.getByRole("button", { name: "Bahçe" }).last().click();
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await expect(page.locator(".gpcard").first()).toHaveAttribute("data-tazelik", "susadi");
  await expect(page.locator(".gpcard").first()).toContainText("Susadı");
  await expect(page.locator(".gpcard").nth(1)).not.toHaveAttribute("data-tazelik", /./);

  // Yaprakların yarısı yeniden sulanınca (bugünün tarihi) çiçek canlanır.
  await page.evaluate((ilk) => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    const d = new Date();
    const bugun = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    ilk.ogeler.slice(0, 4).forEach((o) => (k.done[`0|${ilk.grup}|${ilk.kalip} ${o.kelime}`] = bugun));
    localStorage.setItem("pollangu", JSON.stringify(k));
  }, ilk);
  await page.reload();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.getByTestId("gunluk")).toBeVisible();
  await expect(page.getByTestId("susayan-cicek")).toHaveCount(0);
  expect(hatalar).toEqual([]);
});

test("paylaşım kartı: İstatistiklerim'den ilerleme görseli paylaş menüsüne, yoksa indirmeye gider", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ xp: 640, lang: "en", guest: 1, seeded: 1, done: {}, streak: { n: 3, last: "2000-01-01" } }),
      );
    const w = window as unknown as { __paylasilan: unknown; __paylasimYok?: boolean };
    if (sessionStorage.getItem("paylasim-yok")) return;
    Object.assign(navigator, {
      canShare: (v: ShareData) => !!v.files?.length,
      share: async (v: ShareData) => {
        const f = v.files![0]!;
        const bmp = await createImageBitmap(f);
        w.__paylasilan = { ad: f.name, tur: f.type, en: bmp.width, boy: bmp.height, metin: v.text };
      },
    });
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Profil" }).last().click();
  await page.getByTestId("istatistik-ac").click();
  await page.getByRole("button", { name: /İlerlemeni paylaş/ }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __paylasilan: unknown }).__paylasilan))
    .toEqual({
      ad: "pollangu-ilerleme-ingilizce-tohum.png",
      tur: "image/png",
      en: 1080,
      boy: 1350,
      metin: expect.stringContaining("Tohum (A1)"),
    });

  // Paylaşım API'si yoksa görsel indirilir.
  await page.evaluate(() => sessionStorage.setItem("paylasim-yok", "1"));
  await page.reload();
  await page.getByRole("button", { name: "Profil" }).last().click();
  await page.getByTestId("istatistik-ac").click();
  const indirme = page.waitForEvent("download");
  await page.getByRole("button", { name: /İlerlemeni paylaş/ }).click();
  expect((await indirme).suggestedFilename()).toBe("pollangu-ilerleme-ingilizce-tohum.png");
  await expect(page.getByRole("status")).toHaveText(/Görsel indirildi/);
  expect(hatalar).toEqual([]);
});

test("seri dondurma: dün kaçırılınca seri korunur, Bugün'de dondurma durumu görünür", async ({ page }) => {
  const hatalar = hataTopla(page);
  const gunSonra = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("sv-SE");
  };
  // Kayıt sayfa açılmadan yazılır: açıldıktan sonra yazılırsa yeniden yüklemede uygulamanın kapanış
  // kaydı (pagehide) onu boş kayıtla ezebilir.
  await page.addInitScript(
    (s) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 90, lang: "en", guest: 1, seeded: 1, done: {}, streak: s }),
        );
    },
    { n: 5, last: gunSonra(-2) },
  );
  await page.goto("/app");
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.locator(".bg-mesaj")).toContainText("5 günlük serini koruyor");
  await expect(page.getByTestId("dondurma")).toHaveText("🧊 dondurma hazır");

  // Bugün bir yaprak sulayınca seri 6 olur, dondurma kullanılır.
  await page.getByRole("button", { name: "Bahçe" }).last().click();
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("tab", { name: "Yazma" }).click();
  const kalip = (await page.locator(".yaz-kalip").textContent())!.trim();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(cevaplar.get(`${kalip}|${tr}`)!.slice(kalip.length).trim());
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("seri")).toHaveText("6");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.streak).toEqual({ n: 6, last: gunSonra(0), d: gunSonra(-1) });

  // Mobilde oyun ekranında alt menü gizli: yeniden yükleyince bahçeye dönülür.
  await page.reload();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.locator(".bg-mesaj")).toContainText("seri dondurma serini korudu");
  await expect(page.getByTestId("dondurma")).toHaveText("🧊 6 gün sonra");
  expect(hatalar).toEqual([]);
});

test("canlandırma: dondurmanın kapatamadığı dün 50 güneşle sulanır; seri sürer, toplam XP aynı kalır", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const gunSonra = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("sv-SE");
  };
  const gun = gunNo(new Date());
  // Dün kaçırıldı; dondurma 3 gün önce kullanıldığı için dünü kapatamaz.
  await page.addInitScript(
    (s) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 120, lang: "en", guest: 1, seeded: 1, done: {}, streak: s }),
        );
    },
    { n: 5, last: gunSonra(-2), d: gunSonra(-3) },
  );
  await page.goto("/app");
  await page.getByRole("button", { name: "Bugün" }).last().click();
  const kart = page.getByTestId("canlandirma-karti");
  await expect(kart).toContainText("5 günlük serinde bir yaprak soldu");
  await expect(kart.locator("img")).toHaveAttribute("src", "/img/canlandirma.svg");
  await expect(page.getByTestId("canlandirma-bakiye")).toContainText("120");
  await expect(page.getByTestId("gunes-bakiye")).toHaveText("120 harcanabilir");
  await expect(page.getByTestId("canlandirma-engel")).toHaveCount(0);
  await page.getByTestId("canlandir").click();
  await expect(kart).toHaveCount(0);
  await expect(page.locator(".bg-mesaj")).toContainText("Dünü güneşle suladın, serin kurtuldu.");
  await expect(page.getByTestId("gunes-bakiye")).toHaveText("70 harcanabilir");
  await expect(page.getByTestId("xp")).toHaveText("120");
  const kayit = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(kayit.xp).toBe(120);
  expect(kayit.streak).toEqual({ n: 5, last: gunSonra(-1), d: gunSonra(-3) });
  expect(kayit.rozet.h).toEqual({ s: 50, c: gun });

  // Bugün bir yaprak sulayınca seri 6 olur; dondurma günü değişmez.
  await page.getByRole("button", { name: "Bahçe" }).last().click();
  await page.getByTestId("seviyeler").getByRole("listitem").first().click();
  await page.locator(".gpcard").first().click();
  await page.getByRole("tab", { name: "Yazma" }).click();
  const kalip = (await page.locator(".yaz-kalip").textContent())!.trim();
  const tr = (await page.getByTestId("hedef").textContent())!.trim();
  await page.getByLabel(/Cümlenin devamını yaz/).fill(cevaplar.get(`${kalip}|${tr}`)!.slice(kalip.length).trim());
  await page.getByRole("button", { name: "Kontrol et" }).click();
  await expect(page.getByTestId("seri")).toHaveText("6");
  const sonra = await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!));
  expect(sonra.streak).toEqual({ n: 6, last: gunSonra(0), d: gunSonra(-3) });
  expect(hatalar).toEqual([]);
});

test("canlandırma: bakiye yetmezse kart bilgi verir, düğme kapalı", async ({ page }) => {
  const gunSonra = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("sv-SE");
  };
  await page.addInitScript(
    (s) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 30, lang: "en", guest: 1, seeded: 1, done: {}, streak: s }),
        );
    },
    { n: 4, last: gunSonra(-2), d: gunSonra(-2) },
  );
  await page.goto("/app");
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.getByTestId("canlandirma-engel")).toContainText("50 güneş gerekiyor, sende 30 var");
  await expect(page.getByTestId("canlandir")).toBeDisabled();
});

test("gölge lig: Lig'de 'Geçen haftaki sen' bu haftayı geçen haftanın aynı gününe kadarki XP ile karşılaştırır", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const gun = gunNo(new Date());
  // Bu hafta bugün 30; geçen hafta aynı gün 40; iki hafta önce sayılmaz.
  await page.addInitScript(
    (istat) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem("pollangu", JSON.stringify({ xp: 70, lang: "en", guest: 1, seeded: 1, done: {}, istat }));
    },
    { [gun]: { x: 30 }, [gun - 7]: { x: 40 }, [gun - 14]: { x: 500 } },
  );
  await page.goto("/app");
  // Pazartesi ve ayın 1'inde dönem özeti açılır; Lig düğmesinin önünü kapatmasın.
  await page.waitForTimeout(800);
  const ozet = page.getByTestId("ozet-karti");
  if (await ozet.isVisible()) await ozet.getByRole("button", { name: "Devam" }).click();
  await page.getByTestId("nav-lig").click();
  const golge = page.getByTestId("golge-lig");
  await expect(golge).toContainText("Geçen haftaki sen");
  await expect(page.getByTestId("golge-bu")).toHaveText("30 ☀️");
  await expect(page.getByTestId("golge-gecen")).toHaveText("40 ☀️");
  await expect(page.getByTestId("golge-mesaj")).toContainText("Geçen haftaki sene yetişmek için 10 güneş daha.");
  await expect(page.getByTestId("golge-mesaj")).toContainText("Geçen hafta toplam 40 güneş toplamıştın.");
  expect(hatalar).toEqual([]);
});

test("seri koruma: akşam, bugün çalışılmadıysa Bugün'de seri kartı; dondurma kullanıldıysa 'bu gece bitiyor'", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  const aksam = new Date();
  aksam.setHours(20, 0, 0, 0);
  await page.clock.setFixedTime(aksam);
  const gunSonra = (n: number) => {
    const d = new Date(aksam);
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("sv-SE");
  };
  await page.addInitScript(
    (s) => {
      if (!localStorage.getItem("pollangu"))
        localStorage.setItem(
          "pollangu",
          JSON.stringify({ xp: 300, lang: "en", guest: 1, seeded: 1, done: {}, streak: s }),
        );
      localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
    },
    { n: 6, last: gunSonra(-1), d: gunSonra(-3) },
  );
  await page.goto("/app");
  await page.waitForTimeout(800);
  const ozet = page.getByTestId("ozet-karti");
  if (await ozet.isVisible()) await ozet.getByRole("button", { name: "Devam" }).click();
  await page.getByRole("button", { name: "Bugün" }).last().click();
  await expect(page.getByTestId("seri-koruma")).toContainText("6 günlük serin bu gece bitiyor");
  expect(hatalar).toEqual([]);
});

test("podyum kartı: geçen haftanın ilk 3'üne Pollangu ekibinden tebrik (deneme adresi ?podyum=2)", async ({ page }) => {
  const hatalar = hataTopla(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 70, lang: "en", guest: 1, seeded: 1, done: {} }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
  });
  await page.goto("/app?podyum=2");
  const kart = page.getByTestId("podyum-karti");
  await expect(kart).toContainText("POLLANGU EKİBİNDEN");
  await expect(kart).toContainText("Geçen hafta ikinci oldun!");
  await expect(page.getByTestId("podyum-metni")).toContainText("15 kişilik ligde 2. sıraya");
  await kart.getByRole("button", { name: "Teşekkürler!" }).click();
  await expect(kart).toHaveCount(0);
  expect(hatalar).toEqual([]);
});

test("profil: misafirde gizlilik ve hesap silme bağlantısı var, silme düğmesi yok", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 20, lang: "en", done: {}, guest: 1, seeded: 1 }));
    localStorage.setItem("pl-yenilik-goruldu", "9999-12-31");
  });
  await page.goto("/app");
  await page.getByTestId("nav-profil").click();
  await expect(page.getByTestId("gizlilik-baglantisi")).toHaveAttribute("href", "/gizlilik");
  await expect(page.getByRole("link", { name: "Hesap silme" })).toHaveAttribute("href", "/hesap-sil");
  await expect(page.getByTestId("hesap-sil-ac")).toHaveCount(0);
  // Misafire yedek kodu yerine hesap oluşturma önerilir; yedek bağlantıları küçük kalır.
  await expect(page.getByRole("button", { name: "Yedek kodu al" })).toBeVisible();
  await page.getByTestId("hesap-olustur").click();
  await expect(page).toHaveURL(/\/giris\?devam=\/app&kayit=1$/);
  await expect(page.getByText("Zaten hesabın var mı? Giriş yap")).toBeVisible();
});

test("uygulama (Capacitor): giriş ekranında 'Chrome'da aç' uyarısı yok, Google yerel girişle açılır", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const cagrilar: unknown[] = [];
    Object.assign(window, {
      __cagrilar: cagrilar,
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => "android",
        isPluginAvailable: (ad: string) => ad === "FirebaseAuthentication",
        Plugins: {
          FirebaseAuthentication: {
            signInWithGoogle: async (o: unknown) => {
              cagrilar.push(o);
              throw new Error("The user canceled the sign-in flow.");
            },
          },
        },
      },
    });
  });
  await page.goto("/giris");
  await expect(page.getByText("Google ile giriş burada çalışmaz")).toHaveCount(0);
  await page.getByRole("button", { name: "Google ile devam et" }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __cagrilar: unknown[] }).__cagrilar))
    .toEqual([{ skipNativeAuth: true }]);
  // Vazgeçmek hata göstermez (Next'in boş yol duyurucusu da role=alert taşır: yalnız formun içine bakılır).
  await expect(page.locator(".marka-kart").getByRole("alert")).toHaveCount(0);
  await expect(page.getByText(/Giriş yapılamadı|iptal edildi/)).toHaveCount(0);
});

test("İngilizce → Türkçe: karşılamada English, arayüz İngilizce, kural kartı, Türkçe harfler olmadan yazım kabul", async ({
  page,
}) => {
  const hatalar = hataTopla(page);
  await page.goto("/app");
  await page.getByRole("button", { name: /English · learn Turkish/ }).click();
  await expect(page.getByRole("link", { name: "I have an account" })).toBeVisible();
  await page.getByRole("button", { name: "Start now" }).click();
  await expect(page.getByRole("heading", { name: "Choose your language" })).toBeVisible();
  await expect(page.getByRole("button", { name: /English/ }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Turkish/ })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  // Türkçe kursunun da seviye testi var (İngilizce arayüzle "Into the forest").
  await expect(page.getByRole("button", { name: /Into the forest/ })).toBeVisible();
  await page.getByRole("button", { name: /Start as a seed/ }).click();

  // Kovan (YDS) İngilizce konuşana yok; menü İngilizce.
  await expect(page.getByTestId("nav-kovan")).toHaveCount(0);
  await expect(page.getByTestId("nav-profil")).toHaveText("Profile");
  // Yeni çiçekte kalıbın kuralı İngilizce.
  const k = enTr.seviyeler[0]!.kaliplar[0]!;
  await expect(page.getByTestId("kural-notu")).toContainText(k.not!);

  await page.getByRole("tab", { name: "Writing" }).click();
  await expect(page.getByTestId("kural-notu")).toHaveCount(1);
  const anlam = (await page.getByTestId("hedef").textContent())!.trim();
  const oge = k.ogeler.find((o) => o.ceviri === anlam)!;
  expect(oge, anlam).toBeTruthy();
  // Türkçe harf şeridi imlecin yerine yazar.
  const kutu = page.getByLabel(/Type the rest of the sentence/);
  await kutu.fill("x");
  await page.getByRole("group", { name: "Turkish letters" }).getByRole("button", { name: "ş" }).click();
  await expect(kutu).toHaveValue("xş");
  // Türkçe harfler olmadan ve küçük harfle yazılan cevap doğru sayılır; doğrusu gösterilir.
  const harfsiz = oge.kelime
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşü]/g, (h) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[h]!);
  await kutu.fill(harfsiz);
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByTestId("xp")).toHaveText("15");
  await expect(page.locator(".fbox.ok")).toContainText(tamCumle(k, oge));
  // Konu başlığı İngilizce büyük harf kuralıyla (I, İ değil).
  await expect(page.locator(".core-s")).toHaveAttribute("lang", "en");

  // 2. aşama: Lig ve Rozetler de İngilizce (telefonda ders sırasında menü gizli: sayfayı yeniden aç).
  await page.goto("/app");
  await page.getByTestId("nav-lig").click();
  await expect(page.getByRole("heading", { name: "Flowers at the top" })).toBeVisible();
  await page.getByTestId("nav-profil").click();
  await page.getByTestId("rozetler-ac").click();
  await expect(page.getByTestId("rozet-ilk-cicek")).toContainText("First Flower");
  await expect(page.getByTestId("rozet-ilk-cicek")).toHaveAttribute("aria-label", "First Flower (locked)");
  expect(hatalar).toEqual([]);
});

test("orman: eski ilerlemesi olana Bahçe'de bir kez Ormana gir kartı; test bitince kart ve karşılama seçeneği gider, sıfırlama geri getirmez", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem(
        "pollangu",
        JSON.stringify({ xp: 300, lang: "en", done: { "0|A|I will go": 1 }, guest: 1, seeded: 1 }),
      );
    // Testi bitirmiş gibi işaretleme uygulama yüklenmeden yapılır (sayfa kapanırken uygulama kendi
    // kaydını yazar; açıkken yapılan değişikliği ezebilir).
    if (sessionStorage.getItem("orman-isaretle")) {
      sessionStorage.removeItem("orman-isaretle");
      const k = JSON.parse(localStorage.getItem("pollangu")!);
      localStorage.setItem("pollangu", JSON.stringify({ ...k, orman: ["tr-en"] }));
    }
  });
  await page.goto("/app");
  await expect(page.getByTestId("orman-karti")).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("orman-isaretle", "1"));
  await page.reload();
  await expect(page.getByRole("heading", { name: /Tohumlarını sulamaya/ })).toBeVisible();
  await expect(page.getByTestId("orman-karti")).toHaveCount(0);
  // Sıfırlama: her şey silinir, orman kalır.
  await page.evaluate(() => {
    const k = JSON.parse(localStorage.getItem("pollangu")!);
    localStorage.setItem("pollangu", JSON.stringify({ xp: 0, lang: "en", done: {}, orman: k.orman }));
  });
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("pollangu")!).orman)).toEqual(["tr-en"]);
});

test("orman: Gerek yok kartı bu cihazda gizler", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("pollangu"))
      localStorage.setItem("pollangu", JSON.stringify({ xp: 30, lang: "en", done: {}, guest: 1, seeded: 1 }));
  });
  await page.goto("/app");
  await page.getByTestId("orman-karti").getByRole("button", { name: "Gerek yok" }).click();
  await expect(page.getByTestId("orman-karti")).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Tohumlarını sulamaya/ })).toBeVisible();
  await expect(page.getByTestId("orman-karti")).toHaveCount(0);
});

test("bugün: 3+ gün ara verip dönene 'Tekrar hoş geldin' kartı; yakında çalışana yok", async ({ page }) => {
  const once = (n: number) => new Date(Date.now() - n * 864e5).toLocaleDateString("sv-SE");
  // Kayıt her yüklemede uygulamadan önce yazılır: yenilemede uygulamanın kapanırken kaydettiği eski
  // seri testin değişikliğini ezmesin (son çalışma günü sessionStorage'daki işaretten).
  await page.addInitScript(
    ([bes, bir]) => {
      const son = sessionStorage.getItem("e2e-dun") ? bir : bes;
      localStorage.setItem(
        "pollangu",
        JSON.stringify({
          xp: 40,
          lang: "en",
          done: { "0|A|I will go": 1 },
          guest: 1,
          seeded: 1,
          streak: { n: 2, last: son },
        }),
      );
    },
    [once(5), once(1)],
  );
  await page.goto("/app");
  await page.getByTestId("nav-bugun").click();
  await expect(page.getByTestId("geri-donus")).toContainText("Tekrar hoş geldin");
  await expect(page.getByTestId("geri-donus")).toContainText("5 gün ara verdin");
  // Misafirde bildirim olmadığı için "Hatırlatmaları aç" düğmesi yok.
  await expect(page.getByTestId("geri-donus-hatirlatma")).toHaveCount(0);
  // Dün çalışmış: kart yok.
  await page.evaluate(() => sessionStorage.setItem("e2e-dun", "1"));
  await page.reload();
  await page.getByTestId("nav-bugun").click();
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
  await expect(page.getByTestId("geri-donus")).toHaveCount(0);
});
